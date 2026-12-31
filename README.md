![Toreda](https://content.toreda.com/logo/toreda-logo.png)

[![CI](https://img.shields.io/github/actions/workflow/status/toreda/verify/main.yml?branch=master&style=for-the-badge)](https://github.com/toreda/verify/actions) [![GitHub issues](https://img.shields.io/github/issues/toreda/verify?style=for-the-badge)](https://github.com/toreda/verify/issues)


[![GitHub package.json version (branch)](https://img.shields.io/github/package-json/v/toreda/verify/master?style=for-the-badge)](https://github.com/toreda/verify/releases/latest)
[![GitHub Release Date](https://img.shields.io/github/release-date/toreda/verify?style=for-the-badge)](https://github.com/toreda/verify/releases/latest)

[![license](https://img.shields.io/github/license/toreda/verify?style=for-the-badge)](https://github.com/toreda/verify/blob/master/LICENSE)

# `verify`
Expressive, type-safe validation for TypeScript. Write rules that read like plain English — `value.is.greaterThan(0).and.is.lessThan(100)` — verify entire objects with schemas, and handle the edge cases you'd otherwise hand-roll: type checks, null handling, empty values, and more.

&nbsp;

# Sections
1. [Rulesets](#rulesets)
   1. [How to use `Ruleset`](#how-to-use-ruleset)
   2. [Reading results](#reading-results)
   3. [Built-in Rules](#built-in-rules)
   4. [lessThan](#lessthan)
   5. [greaterThan](#greaterthan)
   6. [between](#between)
   7. [equalTo](#equalto)
2. [Schemas](#schemas)
3. [Checks](#checks)
4. [Rule Validators](#rule-validators)

&nbsp;

# Rulesets
Rulesets allow inlining of complex & reusable validation.

`Ruleset<ValueT>` is a generic collection of rules that perform custom verification. `ValueT` is
the `TypeScript` type of the value to be verified.

```typescript
// Create a ruleset using the expected type to be verified
const ruleset = new Ruleset<number>();
// Get a 'value' object from ruleset used to create rules.
const value = ruleset.value();
```

## How to use `Ruleset`
1. Create a `const ruleset = new Ruleset<ValueT>` where `ValueT` is the `TypeScript` type of the object or value you wish to verify.
2. You now have an empty set of rules.
3. Add a rule to the empty ruleset using `ruleset.add(ruleset.value().must.be.equalTo('cheese'));`

## Reading results
`ruleset.verify(input)` is async and returns a frozen `ReportResult<VerifierResult>`. `ok` is `true` only when the input passed every rule. `data` always has the report: `data.outcome` is `'pass'`, `'fail'`, `'error'`, or `'skip'`. `errorCode` is set only when verification threw instead of failing a rule.

```typescript
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.must.be.greaterThan(10));

const result = await ruleset.verify(50);

if (result.ok) {
	// All rules passed.
} else {
	// One or more rules failed. Details in result.data:
	// result.data.summary.counts -> {pass, fail, error, skip, total, ...}
	// result.data.failedMatchers -> names of matchers that failed.
}
```

## Chaining rules
Combine multiple conditions in a single statement using `and` / `or` after any matcher.

```typescript
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.is.greaterThan(0).and.is.lessThan(100));

const result = await ruleset.verify(55);
```

`and` is evaluated before `or`, so `a.or.b.and.c` passes when `a` passes, or when both `b` and `c` pass.

```typescript
// Passes for 0, and for numbers from 10 to 20.
ruleset.add(value.is.equalTo(0).or.is.greaterThanOrEqualTo(10).and.is.lessThanOrEqualTo(20));
```

### Failure threshold
Verify flag `maxFails` sets how many failed matchers are forgiven. It counts every failed matcher in the ruleset, across all of its rules and statements. When matchers are joined by `or`, only the fails of one side are counted. The default is `0`.

```typescript
// Passes when at most 1 of the 3 matchers fails.
const result = await ruleset.verify(input, {maxFails: 1});
// result.data.summary.counts.failTotal -> failed matchers, forgiven or not.
// result.data.summary.counts.forgivenFails -> failed matchers that were forgiven.
```

### Invalid arguments
Matchers called with arguments they can't use always fail, even with `not`. For example `is.not.divisibleBy(0)` and `is.not.greaterThan(NaN)` fail for every value. Their failed matcher messages end with `(invalid arguments)`.

## Built-in Rules

### Type Checks
`type(typeName: string)` — matches when the value is of the named built-in type.
* `value.is.type('string')`
* `value.is.type('array')`

`match.type(typeName)` and `match.atLeastOneType(typeNames)` — match one type, or any type from a list.
* `value.must.match.type('number')`
* `value.must.match.atLeastOneType(['string', 'number'])`

Supported type names: `array`, `bigint`, `BigInt`, `boolean`, `double`, `float`, `function`, `int`, `iterable`, `null`, `number`, `object`, `string`, `symbol`, `time`, `uint`, `undefined`, `url`.
* `type[]` matches arrays where every item matches `type`, e.g. `string[]`. Empty arrays match.
* `type?` also matches `undefined`, e.g. `string?`.
* `number`, `float`, and `double` don't match `NaN` or infinite numbers.
* `object` doesn't match `null` or arrays. `iterable` matches strings, arrays, maps, sets, and other iterable values.
* `url` matches absolute `http` and `https` URLs, using the same rules as `verifyUrl`. Values with surrounding whitespace don't match. Use `verifyUrl` with flag `schemes` to allow other schemes.

`type` fails for unsupported type names, even with `not`. `atLeastOneType` ignores unsupported names, except with `not`, where they make it fail.

### String Rules
* `value.is.type('type_name')`
* `value.is.not.type('type_name')`
* `value.is.an.html5Tag()`

Some rules can be called using different phrases due to variations in the English language. In these situations, all "paths" to reach the function call produce the same result.
The following produce the same result:
* `value.must.be.an.html5Tag()`
* `value.is.an.html5Tag()`

### Comparison Rules
Invert any rule by using `not` before the helper. If `is.greaterThan(110)` is the helper, then use `is.not.greaterThan(110)`.

* `value.is.equalTo(100)`
* `value.is.greaterThan(110)`
* `value.is.greaterThanOrEqualTo(110)`
* `value.is.lessThan(110)`
* `value.is.lessThanOrEqualTo(110)`
* `value.is.between(0, 100)`

### Number Rules
* `value.is.divisibleBy(2)` — value divides evenly by the argument.
* `value.is.even()` — value is an even number.
* `value.is.odd()` — value is an odd number.
* `value.is.integer()` — value is an integer.
* `value.is.positiveInteger()` — value is an integer, 0 or greater.
* `value.is.negativeInteger()` — value is an integer < 0.
* `value.is.an.int()` — value is an integer.
* `value.is.a.uint()` — value is an unsigned integer (0 or greater).
* `value.is.NaN()` — value is `NaN`. Other number rules exclude `NaN`, so use this to check for `NaN` on purpose.

```typescript
// Validate that input is an even number divisible by 10.
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.is.even().and.is.divisibleBy(10));

const result = await ruleset.verify(20);
```

### Collection Rules
* `value.is.an.array()` — value is an array.
* `value.is.empty()` — value is an empty string (or only whitespace), array, `Map`, `Set`, binary data, or object without keys. Numbers, dates, and other built-in objects are never empty.
* `value.is.iterable()` — value supports iteration, like a string, array, `Map`, or `Set`.
* `value.has.length.equalTo(1)` — value length matches exactly.
* `value.has.length.greaterThan(1)` — value length is above the argument.
* `value.has.length.lessThan(10)` — value length is below the argument.

```typescript
// Validate that string input is non-empty and at most 9 characters.
const ruleset = new Ruleset<string>();
const value = ruleset.value();
ruleset.add(value.is.not.empty().and.has.length.lessThan(10));

const result = await ruleset.verify('cheese');
```

### Contains Rules
Check the elements of an array, `Set`, or `Map`. `Map` elements are its values. Available through `value.contains` or `value.must.contain`.

* `value.contains.oneOf(['a', 'b'])` — contains at least one listed element.
* `value.contains.allOf(['a', 'b'])` — contains every listed element. Passes for an empty list.
* `value.contains.noneOf(['a', 'b'])` — contains none of the listed elements.
* `value.contains.atLeast(2)` — contains at least n elements.
* `value.contains.atMost(5)` — contains at most n elements.
* `value.contains.exactly(3)` — contains exactly n elements.

Elements are compared like `Set` items: objects only match themselves. `NaN` is excluded: a list containing `NaN` is an invalid argument, so the rule always fails, even with `not`. `NaN` elements never match a listed element, and `noneOf` fails when the value contains a `NaN` element. Use `is.NaN()` to check for `NaN` on purpose. Contains rules fail for other values like strings and numbers, even with `not`. To check whether a value is one of several values, use `or`:

```typescript
ruleset.add(value.is.equalTo('red').or.is.equalTo('blue'));
```

```typescript
// Validate that input array contains 'red' or 'blue', but never 'green'.
const ruleset = new Ruleset<string[]>();
const value = ruleset.value();
ruleset.add(value.contains.oneOf(['red', 'blue']).and.contains.noneOf(['green']));

const result = await ruleset.verify(['blue', 'yellow']);
```

### Object Rules
* `value.must.haveProperty('id')` — object has the named property, even when its value is `undefined`. Properties every object has, like `toString`, only count when the object defines its own.
* `value.must.havePropertyWithType('id', 'string')` — object has the named property with the given type. Takes the same type names as `type`.

```typescript
// Validate that input object has an 'id' property of type string.
const ruleset = new Ruleset<{id: string}>();
const value = ruleset.value();
ruleset.add(value.must.havePropertyWithType('id', 'string'));

const result = await ruleset.verify({id: 'user-a97'});
```

### Network Rules
* `value.is.an.ipv4addr()` — value is a valid IPv4 address: 4 numbers from 0 to 255 without leading zeros. Addresses starting with `0.` don't match.
* `value.is.an.ipv6addr()` — value is a valid IPv6 address. Supports `::` and a trailing IPv4 address like `::ffff:192.168.1.1`. Zone IDs like `%eth0` don't match.

```typescript
// Validate that string input is a valid IPv4 address.
const ruleset = new Ruleset<string>();
const value = ruleset.value();
ruleset.add(value.is.an.ipv4addr());

const result = await ruleset.verify('192.168.1.1');
```

### Misc Rules
* `value.is.truthy()` — value evaluates to a truthy value.

## lessThan

```typescript
// Validate whether number input is less than 0.
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.must.be.lessThan(0));

// Tests input against all rules in ruleset.
const result = await ruleset.verify(-99);
```

```typescript
// Validate whether number input is not less than 0.
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.must.not.be.lessThan(0));

// Tests input against all rules in ruleset.
const result = await ruleset.verify(1);
```

## greaterThan
```typescript
// Validate whether number input is greater than 100.
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.must.be.greaterThan(100));

// Tests input against all rules in ruleset.
const result = await ruleset.verify(20000);
```

## between
```typescript
// Validate whether number input is between 0 and 5.
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.must.be.between(0, 5));

// Tests input against all rules in ruleset.
const result = await ruleset.verify(3);
```

## equalTo
```typescript
// Value must be equal to this
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.must.be.equalTo(100));

// Tests input against all rules in ruleset.
const result = await ruleset.verify(100);
```

### `number` values
```typescript
// Validate whether number input is exactly 10.
const ruleset = new Ruleset<number>();
const value = ruleset.value();
ruleset.add(value.must.be.equalTo(10));

// Tests input against all rules in ruleset.
const result = await ruleset.verify(0);
```

### `string` values
```typescript
// Validate whether string input matches 'orange'.
const ruleset = new Ruleset<string>();
const value = ruleset.value();
ruleset.add(value.must.be.equalTo('orange'));

// Tests input against all rules in ruleset.
const result = await ruleset.verify('valuehere');
```

&nbsp;

# Schemas
`Schema` verifies whole objects field-by-field. Define the expected fields and allowed types once, then verify any input object against it. Supports optional fields, default values, `null` types, array types, nested child schemas, custom types, and output transformation.

```typescript
import {Log} from '@toreda/log';
import {Schema, type SchemaData} from '@toreda/verify';

interface UserData extends SchemaData<string | number | boolean> {
	name: string;
	age: number;
	active: boolean;
}

class UserSchema extends Schema<string | number | boolean, UserData, UserData> {
	constructor(base: Log) {
		super({
			name: 'UserSchema',
			fields: [
				{name: 'name', types: ['string']},
				{name: 'age', types: ['number']},
				// Multiple types allowed per field, including 'null'.
				{name: 'active', types: ['boolean', 'null']}
			],
			base: base
		});
	}
}

const base = new Log();
const schema = new UserSchema(base);

// Verify input object against the schema. Returns a frozen Result<SchemaVerified>.
const result = await schema.verify({
	data: {name: 'Ana', age: 30, active: true},
	base: base
});

if (result.ok) {
	// All fields matched schema requirements.
}
```

Use `schema.verifyAndTransform({...})` to verify and map the verified fields onto a typed output object in one call.

## Field types
Each field lists one or more types. A value passes when it matches any of them.

```typescript
fields: [
	// Array of strings. A single string fails, and so does an array for a plain 'string' field.
	{name: 'tags', types: ['string[]']},
	// Optional: the field may be absent. Same as ['string', 'undefined'].
	{name: 'nickname', types: ['string?']},
	// Optional array.
	{name: 'aliases', types: ['string[]?']},
	// Used in output when the optional field is absent. Must match the field's types.
	{name: 'role', types: ['string?'], defaultValue: 'member'},
	// Each array item may be a string or null.
	{name: 'notes', types: ['string[]', 'null[]']}
]
```

* `defaultValue` does not make a field optional by itself. The field also needs `undefined` or a `?` type.
* Rules on a field are not applied to `null` values the field's types accept.
* Input keys without a matching schema field are ignored. Set `options: {strict: true}` on the schema to fail verification with `unknown_field` instead.
* Custom types are registered with `custom: {schemas: {...}, verifiers: {...}}`. Schemas verify nested objects and verifier functions verify any value.
* A schema with an empty or duplicate field name throws when constructed.

**Note:** `base` accepts any `LogLike` logger. The example above uses [`@toreda/log`](https://www.npmjs.com/package/@toreda/log), which is installed separately.

&nbsp;

# Checks
Checks are standalone verifier functions. Each returns a frozen `Result`: read `ok` for the outcome, `data` for the verified value, and `errorCode` for the failure reason. Checking `ok` narrows `data`: it's the verified value when `ok` is `true`, and `null` when `ok` is `false`.

```typescript
const result = verifyUrl(input);
if (result.ok) {
	use(result.data); // string
} else {
	log(result.errorCode);
}
```

Results are frozen, so they can be read but not changed. Custom type verifiers return the same shape. Build one with `resultOk(data)` or `resultFail(errorCode)`.

## `verifyArray`
Check that `value` is a valid array.
```typescript
const result = verifyArray<string>(['a', 'b']);
// result.ok -> true, result.data -> ['a', 'b']
```
## `verifyArrayEmpty`
Check that `value` is a valid array and empty.
```typescript
const result = verifyArrayEmpty([]);
// result.ok -> true

const result2 = verifyArrayEmpty(['a']);
// result2.ok -> false
```
## `verifyBigInt`
Check that `value` is a `BigInt` type, is an integer, and is finite.
```typescript
const result = verifyBigInt(BigInt(10));
// result.ok -> true, result.data -> 10n
```
## `verifyBoolean`
Check that `value` has a boolean value `true` or `false`. Does not use type coercion.
```typescript
const result = verifyBoolean(false);
// result.ok -> true, result.data -> false

const result2 = verifyBoolean(1);
// result2.ok -> false - no type coercion.
```
## `verifyStringId`
Configurable validator for string-based ID values. Accepts a number of boundary condition parameters including min/max length, allow empty, allow nulls, auto-trim, etc. The first argument names the ID field in error codes.
```typescript
const result = verifyStringId('user_id', 'usr-a97x', {
	length: {min: 3, max: 32}
});
// result.ok -> true, result.data -> 'usr-a97x'
```
## `verifyUrl`
Check that `value` is an absolute URL using an allowed scheme. Only `http` and `https` are allowed unless flag `schemes` is set. Letter case and a trailing `:` are ignored in `schemes`.

* `http`, `https`, `ws`, `wss`, and `ftp` URLs need a host. URLs with other schemes, like deep links (`myapp:open`) and `mailto:a@example.com`, don't.
* `http`, `https`, `ws`, `wss`, `ftp`, and `file` URLs need exactly `//` after the scheme, so `https:example.com` and `https:///example.com` fail.
* Values with whitespace, control characters, or backslashes fail. Values are trimmed first unless flag `notrim` is `true`.
* Length defaults to 1 to 2048 characters and can be set with `length: {min, max}`.

Allowing `javascript` or `data` lets URLs run scripts when used as links.

```typescript
const result = verifyUrl('https://www.toreda.com');
// result.ok -> true, result.data -> 'https://www.toreda.com'

const result2 = verifyUrl('not a url');
// result2.ok -> false, result2.errorCode -> 'bad_format'

const result3 = verifyUrl('javascript:alert(1)');
// result3.ok -> false, result3.errorCode -> 'unsupported_value'

// Allow deep links for your app alongside https.
const result4 = verifyUrl('myapp://open?id=42', {schemes: ['https', 'myapp']});
// result4.ok -> true
```

Error codes: `missing`, `bad_format`, `unsupported_value` (scheme not allowed), `too_short`, `too_long`, and `bad_arg_format` (`schemes` is empty or has an invalid scheme name).

&nbsp;

# Rule Validators
Rule validators check for a single condition using one or more function arguments and return a strict `boolean` value `true` or `false`.


## Maths
### `powOf`
Determine if `value` is a power of `base`: `base` raised to a whole number exponent, 0 or greater. `1` is a power of every base, and negative bases work, so `-8` is a power of `-2`. Returns `false` when `value` or `base` is `NaN` or infinite.

&nbsp;

**Use cases**
  * User uploaded image dimensions.
  * Texture sizes with size requirements, e.g. the power of 2 rule.
  * Cases where inputs may have non-number or non-finite values.
* Performs type and bound checks on values before attempting to use math functions and returns `false` if the call would otherwise fail.

&nbsp;
```typescript
// Result is TRUE - 1000 is 10^3.
const result = powOf(1000, 10);
```
```typescript
// Result is FALSE - 0.5 is 2^-1, and negative exponents don't count.
const result = powOf(0.5, 2);
```

### `between`
Determine if `value` is strictly greater than `left` AND less than `right`. `value` must be a finite number. `left` and `right` can be `Infinity` or `-Infinity`, but not `NaN`. Async — returns a `Promise<boolean>`.
```typescript
// Result is TRUE - 15 is between 10 and 20.
const result = await between(10, 15, 20);
```

### `divisible`
Determine if `value` divides evenly by `by`. Returns `false` for non-finite inputs or division by zero.
```typescript
// Result is TRUE.
const result = divisible(10, 5);
```

### `even` / `odd`
Determine if `value` is an even or odd number.
```typescript
// Result is TRUE.
const result = even(4);
```
```typescript
// Result is TRUE.
const result = odd(3);
```

### `greaterThan` / `greaterThanEqualTo`
Determine if `left` is greater than (or equal to) `right`. Returns `false` when `left` is not a finite number or `right` is not a number. `right` can be `Infinity` or `-Infinity`.
```typescript
// Result is TRUE.
const result = greaterThan(10, 5);
```
```typescript
// Result is TRUE.
const result = greaterThanEqualTo(10, 10);
```

### `lessThan` / `lessThanEqualTo`
Determine if `left` is less than (or equal to) `right`. Returns `false` when `left` is not a finite number or `right` is not a number. `right` can be `Infinity` or `-Infinity`.
```typescript
// Result is TRUE.
const result = lessThan(5, 10);
```
```typescript
// Result is TRUE.
const result = lessThanEqualTo(10, 10);
```

### `equalTo`
Determine if `left` is strictly equal to `right`, like `===`. No type coercion. Returns `false` when either value is `NaN`, including `equalTo(NaN, NaN)`. Arrays are equal when their items are equal by the same rules, including nested arrays, so arrays with `NaN` items are never equal. Other objects, like `{}` and `Map`, are only equal to themselves.
```typescript
// Result is FALSE - strict comparison, no coercion.
const result = equalTo(1, '1');
```

### `positiveInteger` / `negativeInteger`
Determine if `value` is a positive integer (0 or greater), or a negative integer (less than 0).
```typescript
// Result is TRUE.
const result = positiveInteger(5);
```
```typescript
// Result is TRUE.
const result = negativeInteger(-5);
```

&nbsp;

---

&nbsp;
## Numbers
Number type guards narrow to branded number types: `isNumber` to `FiniteNumber`, `isInt` to `Int`, `isUInt` and `isIntPos` to `UInt`, `isIntNeg` to `NegativeInt`, and `isPrimeInt` to `PrimeInt`. Branded values work anywhere a `number` does, and each brand is accepted where the brands it's nested in are expected, e.g. a `UInt` where an `Int` is expected. A `false` result doesn't narrow a value typed `number` to `never`.

```typescript
function half(value: number): number {
	if (!isInt(value)) {
		// value is still a number here.
		return value / 2;
	}

	// value is an Int here.
	return Math.floor(value / 2);
}
```

### `isInt`
Determine if `value` is an integer. Type guard for `number`.
```typescript
// Result is TRUE.
const result = isInt(10);

// Result is FALSE.
const result2 = isInt(1.5);
```

### `isIntPos` / `isIntNeg`
Determine if `value` is a positive integer (0 or greater), or a negative integer (less than 0).
```typescript
// Result is TRUE.
const result = isIntPos(3);
```
```typescript
// Result is TRUE.
const result = isIntNeg(-3);
```

### `isUInt`
Determine if `value` is an unsigned integer (0 or greater).
```typescript
// Result is TRUE.
const result = isUInt(0);

// Result is FALSE.
const result2 = isUInt(-1);
```

### `isNumber`
Determine if `value` is a usable number. Returns `false` for `NaN`, `Infinity`, and `-Infinity`, because calculations can't safely use them. Type guard for `number`.
```typescript
// Result is TRUE.
const result = isNumber(1.5);
```

### `isNumberFinite`
Determine if `value` is a finite number. Returns `false` for `NaN`, `Infinity`, and `-Infinity`.
```typescript
// Result is FALSE.
const result = isNumberFinite(Number.POSITIVE_INFINITY);
```

### `isPrimeInt`
Determine if `value` is a prime number.
```typescript
// Result is TRUE.
const result = isPrimeInt(7);
```

### `isBigInt`
Determine if `value` is a `BigInt` type. Type guard for `bigint`.
```typescript
// Result is TRUE.
const result = isBigInt(BigInt(10));
```

&nbsp;

---

&nbsp;
## Collections
### `isArray`
Determine if `value` is an array.
```typescript
// Result is TRUE.
const result = isArray([]);

// Result is FALSE.
const result2 = isArray('string');
```

### `isArrayEmpty`
Determine if `value` is an array and if so, whether it's empty. Does not throw. Returns `false` in all cases where `value` is not an array.

&nbsp;

```typescript
const value: string[] = ['one'];

// Result is FALSE.
const result = isArrayEmpty(value);
```



```typescript
// Result is FALSE.
const result = isArrayEmpty(null);
```

```typescript
// Result is FALSE.
const result = isArrayEmpty({});
```

### TypeScript Equivalent
```typescript
const value: unknown = '081408';
const result = Array.isArray(value) && value.length === 0;
```

### `isArrayNotEmpty`
Determine if `value` is an array containing at least one element. Returns `false` when `value` is not an array.
```typescript
// Result is TRUE.
const result = isArrayNotEmpty(['one']);

// Result is FALSE.
const result2 = isArrayNotEmpty([]);
```

### `isIterable`
Determine if `value` supports sync or async iteration (strings, arrays, Maps, Sets, generators, etc.).
```typescript
// Result is TRUE.
const result = isIterable(['a', 'b']);

// Result is FALSE.
const result2 = isIterable(11);
```

### `empty`
Determine if `value` is empty. Works with strings, arrays, `Map`, `Set`, binary data, and plain objects. Strings containing only whitespace are empty. Other values like numbers and dates are never empty.
```typescript
// Result is TRUE.
const result = empty('');

// Result is FALSE.
const result2 = empty(['a']);
```

&nbsp;

---

&nbsp;
## Strings
### `isString`
Determine if `value` is a string.
```typescript
// Result is TRUE.
const result = isString('one');

// Result is FALSE - no coercion of non-string values.
const result2 = isString(111);
```

### `isStringNotEmpty`
Determine if `value` is a string with a length of at least 1. Type guard for `string`.
```typescript
// Result is TRUE.
const result = isStringNotEmpty('one');

// Result is FALSE.
const result2 = isStringNotEmpty('');
```

### `isHtml5Tag`
Determine if `value` is a valid HTML5 tag name. Letter case is ignored, but surrounding whitespace is not, so `' div '` returns `false`. Type guard for `Html5Tag`.
```typescript
// Result is TRUE.
const result = isHtml5Tag('div');

// Result is FALSE.
const result2 = isHtml5Tag('not-a-tag');
```

&nbsp;

---

&nbsp;
## Booleans & Misc
### `isBoolean`
Determine if `value` is a strict boolean `true` or `false`. No type coercion. Type guard for `boolean`.
```typescript
// Result is TRUE.
const result = isBoolean(false);

// Result is FALSE - truthy, but not a boolean.
const result2 = isBoolean(1);
```

### `isTruthy`
Determine if `value` evaluates to a truthy value.
```typescript
// Result is TRUE.
const result = isTruthy('one');

// Result is FALSE.
const result2 = isTruthy(0);
```

&nbsp;

# Package
`@toreda/verify` on [NPM](https://www.npmjs.com/package/@toreda/verify).

&nbsp;

# Source Code
`@toreda/verify` source on [Github](https://github.com/toreda/verify).


&nbsp;
# Contributions
Bug reports, comments, and pull requests are welcome.

&nbsp;
# Legal

## License
[MIT](LICENSE) &copy; Toreda, Inc.

## Copyright
Copyright &copy; 2019 - 2026 Toreda, Inc. All Rights Reserved.

&nbsp;

# Github
https://github.com/toreda

# Website
https://www.toreda.com
