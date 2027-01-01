# Migrating to 1.0
1.0 changes the API from 0.13. This guide covers the changes most code needs. The [CHANGELOG](../CHANGELOG.md) lists every change, including behavior fixes.

## Everything is synchronous
Rulesets, schemas, and predicates return their results directly. Remove `await`.

```typescript
// 0.13
const result = await ruleset.verify(value);
// 1.0
const result = ruleset.verify(value);
```

Custom type verifiers must be synchronous too. A verifier that returns a promise fails with `custom_type_verifier_async:<name>`.

## Results are plain objects
Results are frozen objects instead of `Fate` objects. Read properties instead of calling methods: `result.ok` instead of `result.ok()`, and `result.errorCode` instead of `result.errorCode()`. Build custom verifier results with `resultOk(data)` and `resultFail(errorCode)`.

## Ruleset results
`ruleset.verify` returns the value as `data` when it passes, and the report as `report`:

| 0.13 | 1.0 |
| --- | --- |
| `result.data.outcome` | `result.report.outcome` |
| `result.data.failedMatchers` | `result.report.failedMatchers` |
| `result.data.summary` | `result.report.summary` |
| `errorCode` is empty when a rule fails | `errorCode` is `rules_fail` when a rule fails |

`data` is typed by the ruleset's base, which checks the value's type before the rules: `new Ruleset('int')`, `new Ruleset('string | null')`, or a type guard like `new Ruleset(isPositiveInt)`. Without a base, `new Ruleset<T>()` still types the matchers for `T`, but `data` is `unknown`, because nothing checks that the value is a `T`. Add a base to rulesets whose `data` you use. Schema field `rules` don't need one.

## Schemas
Schemas are created directly instead of by subclassing, and their output type is inferred. `fields` is an object keyed by field name. Loggers are optional, and `verify` takes the data itself:

```typescript
// 0.13
interface UserData extends SchemaData<string | number> {
	name: string;
	age: number;
}

class UserSchema extends Schema<string | number, UserData, UserData> {
	constructor(base: Log) {
		super({
			name: 'User',
			fields: [
				{name: 'name', types: ['string']},
				{name: 'age', types: ['number']}
			],
			base: base
		});
	}
}

const result = await new UserSchema(base).verifyAndTransform({data: input, base: base});

// 1.0
const userSchema = new Schema({
	name: 'User',
	fields: {name: 'string', age: 'number'}
});
type User = Infer<typeof userSchema>;

const result = userSchema.verify(input);
```

* `verify` returns the output object. `verifyAndTransform` and `Map` output are gone.
* `transformOutput` is now `transform`, which receives the output object and returns the new output.
* `options: {strict}` is now `strict`, and it's `true` by default. Input keys without a matching field fail with `unknown_field`. Set `strict: false` to ignore them, as 0.x did.
* `base` is now the optional `log`.
* Field `type` is gone. Use `types`.
* Failed results have `path`, like `['tags', 1]`. Error codes no longer have `verify` or `init.data` in their paths: `schemas:User:verify|empty_schema_object` is now `schemas:User|empty_schema_object`.
* The constructor throws for unsupported field types and invalid custom types. They used to fail each time `verify` ran.
* The constructor throws when a field lists a type and a wider type that contains it, like `['string', 'email']` where `email` is a string type, or `['number', 'int']`. The first matching type wins, so the wider type skipped the narrower type's checks. Keep the narrower type.
* Failed results have `errors`, with every error by default, up to the first 1,000, each with a readable `message`. Set `allErrors: false` to stop at the first error, like before.
* Verified output uses branded types for narrow types: `int` is `Int`, `uint` is `UInt`, `number` is `FiniteNumber`, and `url` is `Url`. They work anywhere a `number` or `string` does. Code that assigns a plain `number` to a variable typed with them needs a check like `isInt` first.
* Define format-checked types like phone numbers in `custom.types` with a `base` type and `rules`, in place of verifier functions that check the base type themselves.

## Type names
`BigInt`, `float`, and `double` are removed. Use `bigint` and `number`. `datetime`, `json`, `serialized`, and `none` are removed: they had no check and failed for every value. For dates, use `isodate`, `isodatetime`, or `date`. New built-in names `date`, `email`, `isodate`, `isodatetime`, and `uuid` can't be custom type names, so rename custom types that use them, like a custom `email` verifier. Nested arrays like `int[][]` are not type specs. See [type names](types.md).

## Renamed functions
| 0.13 | 1.0 |
| --- | --- |
| `between(left, value, right)` | `isBetween(value, min, max)`. Note the argument order. Synchronous. |
| `divisible(value, by)` | `isDivisibleBy(value, by)` |
| `empty(value)` | `isEmpty(value)` |
| `even(value)` / `odd(value)` | `isEven(value)` / `isOdd(value)`. Non-integers like `3.5` are no longer odd. |
| `powOf(value, base)` | `isPowerOf(value, base)` |
| `isIntPos(value)`, `positiveInteger(value)` | `isPositiveInt(value)`. `0` is no longer positive. Use `isUInt` to accept it. |
| `isIntNeg(value)`, `negativeInteger(value)` | `isNegativeInt(value)` |
| `isNumberFinite(value)` | `isNumber(value)` |

## Renamed matchers
| 0.13 | 1.0 |
| --- | --- |
| `is.integer()` | `is.an.int()` |
| `is.positiveInteger()` | `is.a.positiveInt()` (greater than `0`), or `is.a.uint()` (`0` or greater) |
| `is.negativeInteger()` | `is.a.negativeInt()` |
| `is.an.ipv4addr()` / `is.an.ipv6addr()` | `is.an.ipv4Addr()` / `is.an.ipv6Addr()` |
| `must.equal(x)` | `must.be.equalTo(x)` |

`a` and `an` have the same matchers, and `must.be` has the same matchers as `is`, so `must.be.even()` and `has.length.greaterThanOrEqualTo(n)` now work.

Matchers are typed by the ruleset's value type. If a `Ruleset<T>` used matchers for other types, like `contains` on a `Ruleset<number>`, give the ruleset the type it really checks, or use `new Ruleset()` for unknown values.

## Removed exports
The block and matcher classes, matcher factories (`matcherMk*`), tracer, error, and transform helpers, and `pctLabel` are no longer exported. Block types are still exported as types. Also removed: `verify` (use `Ruleset`), `matchesType` and `matchesAnyType` (use `valueIsType`), `builtinTypes` and `schemaFieldTypes` (use `typeNames`), `SchemaConfig`, `SchemaField`, `CustomTypes`, and `Codes`.

## New exports
`greaterThanOrEqualTo`, `lessThanOrEqualTo`, `isPositiveInt`, `isNegativeInt`, `isEven`, `isOdd`, `isBetween`, `isDivisibleBy`, `isPowerOf`, `isUrl`, `typeNames`, `isTypeName`, `valueIsType`, `valueTypeSupported`, the result helpers `resultOk`, `resultFail`, and `isResult`, `Infer`, `InferInput`, the `StandardSchemaV1` type, and branded number types like `Int` and `PositiveInt`.
