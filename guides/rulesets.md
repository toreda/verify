# Rulesets
A `Ruleset` verifies a value against rules written as plain-English chains.

```typescript
import {Ruleset} from '@toreda/verify';

const ruleset = new Ruleset('int');
const value = ruleset.value();
ruleset.add(value.is.greaterThan(0).and.is.lessThan(100));
ruleset.add(value.is.not.equalTo(13));

const result = ruleset.verify(42);
```

1. Create a ruleset with a base, the type of value it checks: `new Ruleset('int')`.
2. Get a value object with `ruleset.value()`, and write each statement as a chain starting from it.
3. Add rules with `ruleset.add(...)`. A rule passes when all of its statements pass, and the ruleset passes when its base and all of its rules pass.

## Base
The base checks the value's type before the rules run, and types the result's `data`. It's one of:

* A [type spec](types.md), like `'string'`, `'int[]'`, or `'string | null'`. A misspelled type name is a compile error, and the constructor throws for one in JavaScript.
* A type guard, like `isPositiveInt` or your own `(value: unknown): value is Point => ...`. TypeScript also infers guards from simple functions like `(value: unknown) => typeof value === 'string'`.

```typescript
const tags = new Ruleset('string[]');
tags.add(tags.value().has.length.lessThan(3));

tags.verify(['a']).data; // string[]
tags.verify('a').report.messages; // ['Must be of type string[]']

const positive = new Ruleset(isPositiveInt);
positive.verify(0).report.messages; // ['Must satisfy isPositiveInt']
```

* When the value doesn't match the base, verification stops: the rules don't run, `errorCode` is `rules_fail`, and the report describes only the base. `maxFails` never forgives it.
* Matchers use the base's plain type, so `new Ruleset('int')` offers number matchers, and `equalTo(5)` takes a plain `number`. `data` keeps the brand, like `Int`.
* Without a base, `new Ruleset<T>()` types the matchers for `T`, but nothing checks that a value is a `T`, so `data` is `unknown`. Use that for schema field `rules`, where the schema checks the type, or add a base.

## Typed matchers
Matchers which can't check the ruleset's value type are compile errors, and the error names the reason:

```typescript
new Ruleset<string>().value().is.greaterThan(5);
// Type 'MatcherUnavailable<"needs a number value">' has no call signatures.

new Ruleset<number>().value().is.equalTo('5');
// Argument of type 'string' is not assignable to parameter of type 'number'.
```

`new Ruleset()` without a type or base checks `unknown` values, and every matcher is available.

## Results
`verify` returns a frozen result. When the base and every rule pass, `ok` is `true` and `data` is the value you passed, typed by the base, or `unknown` without one. Neither `data` nor `report` is frozen. Otherwise `data` is `null` and `errorCode` is `rules_fail` when rules fail, `rules_error` when a matcher throws, or the exception's code when verification itself throws. `report` describes the outcome either way:

```typescript
const result = ruleset.verify(150);

result.ok; // false
result.errorCode; // 'rules_fail'
result.report.outcome; // 'fail'. Also 'pass', 'error', or 'skip'.
result.report.messages; // ['Must be less than 100']
result.report.failedMatchers; // ['value (150) is < 100']
result.report.summary.counts; // {pass, fail, error, skip, total, failTotal, forgivenFails, ...}
```

`messages` describes each failed matcher in words, for users. `failedMatchers` describes the same matchers with the value, for debugging. When values can be sensitive and descriptions are logged or stored, set flag `omitValues` to leave values out of them (see [Labels in messages](#labels-in-messages)). A matcher that throws has the reason at the end of its description in `failedMatchers`, like `value (1) must satisfy isSlug (error: table missing)`.

Rulesets also implement [Standard Schema](https://standardschema.dev). Failed results have one issue for each failed matcher, with its readable message.

## Chaining
Combine matchers in a statement with `and` and `or`:

```typescript
ruleset.add(value.is.greaterThan(0).and.is.not.equalTo(13));

// Passes for 0, and for numbers from 10 to 20.
ruleset.add(value.is.equalTo(0).or.is.greaterThanOrEqualTo(10).and.is.lessThanOrEqualTo(20));
```

`and` is evaluated before `or`, so `a.or.b.and.c` passes when `a` passes, or when both `b` and `c` pass. After `and` or `or`, a chain continues with `is`, `has`, `have`, `contains`, `contain`, `matches`, or `must`.

## Inverting with `not`
`not` inverts the next matcher only: `value.is.not.empty()`, `value.must.not.be.lessThan(5)`, `value.has.not.length.equalTo(3)`, `value.contains.not.oneOf(['a'])`, and `value.does.not.contain.oneOf(['a'])`. After a link, use `and.is.not` or `and.not.is`.

Matchers called with arguments they can't use always fail, even with `not`. For example `is.not.divisibleBy(0)` and `is.not.greaterThan(NaN)` fail for every value. Their failure messages end with `(invalid arguments)`.

## Matchers
Phrases with the same meaning reach the same matchers: `value.is.lessThan(5)` and `value.must.be.lessThan(5)` are the same, and so are `value.is.an.int()` and `value.is.a.int()`.

### Numbers
Available when the value type can be a number. They fail for `NaN`, `Infinity`, and `-Infinity`. Limits can be `Infinity` or `-Infinity`.

| Matcher | Passes when the value |
| --- | --- |
| `is.lessThan(n)` | is less than `n` |
| `is.lessThanOrEqualTo(n)` | is less than or equal to `n` |
| `is.greaterThan(n)` | is greater than `n` |
| `is.greaterThanOrEqualTo(n)` | is greater than or equal to `n` |
| `is.between(min, max)` | is greater than `min` and less than `max` |
| `is.divisibleBy(n)` | divides evenly by `n` |
| `is.even()` / `is.odd()` | is an even or odd integer |
| `is.an.int()` | is an integer |
| `is.a.uint()` | is an integer, `0` or greater |
| `is.a.positiveInt()` | is an integer greater than `0` |
| `is.a.negativeInt()` | is an integer less than `0` |
| `is.NaN()` | is `NaN`. Other matchers treat `NaN` as unusable, so use this to check for it on purpose. |

### Length
Available when the value type has a `length`, like a string or array. They fail for values without a `length`.

| Matcher | Passes when the length |
| --- | --- |
| `has.length.equalTo(n)` | is `n` |
| `has.length.lessThan(n)` / `has.length.lessThanOrEqualTo(n)` | is less than (or equal to) `n` |
| `has.length.greaterThan(n)` / `has.length.greaterThanOrEqualTo(n)` | is greater than (or equal to) `n` |
| `has.length.between(min, max)` | is greater than `min` and less than `max` |

### Collections
Available when the value type can be an array, `Set`, or `Map`. They check elements: array and `Set` items, or `Map` values. They fail for other values, even with `not`. Also written `must.contain` and `does.contain`.

| Matcher | Passes when the collection |
| --- | --- |
| `contains.oneOf(list)` | contains at least one listed element |
| `contains.allOf(list)` | contains every listed element. Passes for an empty list. |
| `contains.noneOf(list)` | contains none of the listed elements |
| `contains.atLeast(n)` | has at least `n` elements |
| `contains.atMost(n)` | has at most `n` elements |
| `contains.exactly(n)` | has exactly `n` elements |

Elements are compared like `Set` items, so objects only match themselves. A list containing `NaN` is an invalid argument, and `noneOf` fails when the collection contains `NaN`.

### Objects
Available when the value type can be an object.

| Matcher | Passes when the value |
| --- | --- |
| `must.haveProperty(name)` | has the property, even when its value is `undefined`. Members every object has, like `toString`, only count when the object defines its own. |
| `must.havePropertyWithType(name, type)` | has the property, and its value matches the [type spec](types.md) or union |

### Strings
Available when the value type can be a string.

| Matcher | Passes when the value |
| --- | --- |
| `is.an.ipv4Addr()` | is an IPv4 address: 4 numbers from 0 to 255 without leading zeros, not starting with `0.` |
| `is.an.ipv6Addr()` | is an IPv6 address. Supports `::` and a trailing IPv4 address like `::ffff:192.168.1.1`. Zone IDs like `%eth0` don't match. |
| `is.an.html5Tag()` | is an HTML5 tag name. Letter case is ignored. |
| `is.an.email()` | is an email address, with the same rules as `isEmail` |
| `is.a.uuid()` | is a UUID, with the same rules as `isUuid` |
| `is.an.isoDate()` | is a `YYYY-MM-DD` date string, with the same rules as `isIsoDate` |
| `is.an.isoDateTime()` | is an RFC 3339 date and time string, with the same rules as `isIsoDateTime` |
| `matches.pattern(regex)` / `must.match.pattern(regex)` | is a string the regular expression matches |

`pattern` works like `RegExp.test`, so it matches anywhere in the string unless the pattern is anchored with `^` and `$`:

```typescript
const zip = new Ruleset<string>();
zip.add(zip.value().must.match.pattern(/^\d{5}$/));
zip.add(zip.value().matches.not.pattern(/^0{5}$/));

zip.verify('02139').ok; // true
zip.verify('2139').ok; // false
zip.verify('a 02139 b').ok; // false. Without ^ and $, /\d{5}/ would match it.
```

* Values that aren't strings fail, even with `not`. They aren't converted to strings, so `pattern(/\d/)` fails for the number `5`.
* Flags work as usual, like `i` for case-insensitive matching. Each check starts at the beginning of the string, so `g` and `y` patterns give the same result every time, and the rule doesn't change the pattern's `lastIndex`.
* A pattern that isn't a `RegExp` is an invalid argument.
* `pattern` can follow `and` and `or`, like `value.has.length.lessThan(50).and.matches.pattern(/^[a-z]+$/)`.

### Any value

| Matcher | Passes when the value |
| --- | --- |
| `is.equalTo(x)` | is strictly equal to `x`, like `===`. Arrays are equal when their items are. `NaN` is never equal. |
| `is.oneOf(list)` | is one of the listed values, compared like `Set` items. A list containing `NaN` is an invalid argument. |
| `is.type(spec)` | matches the [type spec](types.md), like `'string'`, `'int[]'`, or `'url?'`, or any member of a union, like `'string \| null'` |
| `must.match.type(spec)` | same as `is.type` |
| `must.match.atLeastOneType(specs)` | matches at least one type spec |
| `is.empty()` | is an empty or whitespace-only string, an empty array, `Map`, `Set`, or binary data, or an object without keys. Numbers, dates, and other built-in objects are never empty. |
| `is.iterable()` | supports iteration, like a string, array, `Map`, or `Set` |
| `is.an.array()` | is an array |
| `is.truthy()` | is truthy |

### Custom predicates
`must.satisfy(predicate, label?)` passes when the predicate returns `true`. Use it for checks no built-in matcher covers:

```typescript
function isSlug(value: unknown): boolean {
	return typeof value === 'string' && /^[a-z]+(-[a-z]+)*$/.test(value);
}

const slug = new Ruleset<string>();
slug.add(slug.value().must.satisfy(isSlug));
slug.add(slug.value().must.not.satisfy((value) => value === 'admin', 'reserved'));

slug.verify('my-post').ok; // true
slug.verify('My Post').report.failedMatchers; // ['value (My Post) must satisfy isSlug']
slug.verify('admin').report.failedMatchers; // ['value (admin) must not satisfy reserved']
```

* The predicate receives the value as `unknown`, because a ruleset can verify any value, and matchers joined by `and` all run even when an earlier one fails. Check the value's type in the predicate. Predicates like `isEven` and `isUrl` work as they are.
* It must return a boolean. Any other result is an error, never a pass, even with `not`. That includes a promise from an async function and `undefined` from a missing `return`. Exceptions it throws are errors too. Errors fail the ruleset with `rules_error`, and the failure message says why, like `value (1) must satisfy isSlug (error: predicate returned a promise, but predicates must be synchronous)`.
* `label` names the predicate in failure messages. It defaults to the function's name, and anonymous functions have no name.
* `must.satisfy` can follow `and` and `or`, like `value.is.type('string').and.must.satisfy(isSlug)`.

## Failure threshold
Flag `maxFails` sets how many failed matchers are forgiven. It counts every failed matcher in the ruleset, across all of its rules and statements. When matchers are joined by `or`, only the fails of one side count. The default is `0`.

```typescript
// Passes when at most 1 matcher fails.
const result = ruleset.verify(input, {maxFails: 1});
result.report.summary.counts.failTotal; // failed matchers, forgiven or not
result.report.summary.counts.forgivenFails; // failed matchers that were forgiven
```

## Labels in messages
Failure messages start with `value`. Set flag `valueLabel` to name the value instead:

```typescript
ruleset.verify(150, {valueLabel: 'age'}).report.failedMatchers; // ['age (150) is < 100']
```

Set flag `omitValues` to leave values out of `failedMatchers`:

```typescript
ruleset.verify(150, {valueLabel: 'age', omitValues: true}).report.failedMatchers; // ['age is < 100']
```

Schemas set it for field rules, so schema error codes never include values.
