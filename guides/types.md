# Type names
One list of type names is used everywhere types are named: schema fields, `is.type`, `must.match.type`, `must.match.atLeastOneType`, and `must.havePropertyWithType`. It's exported as `typeNames`, and `TypeName` is its type.

TypeScript types narrower than a TypeScript primitive are brands in verified output, like `Int` for `int`. Brands work anywhere their base type does, but a plain `number` isn't an `Int`, so values must be verified first. Input types use the plain type, like `number`.

| Name | Matches | TypeScript type |
| --- | --- | --- |
| `array` | any array. With schema field `items`, an array with those items. | `unknown[]`, or a tuple of the items' types |
| `bigint` | a `bigint` | `bigint` |
| `boolean` | `true` or `false`. No coercion. | `boolean` |
| `date` | a `Date` object holding a real time. `new Date('x')` and date strings fail. | `Date` |
| `email` | an email address, with the rules browsers use for `<input type="email">`. See `isEmail`. | `Email` |
| `function` | a function | `(...args: never[]) => unknown` |
| `int` | a finite integer | `Int` |
| `isodate` | a real date as a `YYYY-MM-DD` string, like `'2024-02-29'` | `IsoDate` |
| `isodatetime` | an RFC 3339 date and time string with an offset, like `'2024-02-29T13:45:00Z'`, as `toISOString` returns. See `isIsoDateTime`. | `IsoDateTime` |
| `iterable` | a string, array, `Map`, `Set`, or other iterable value | `Iterable<unknown>` |
| `null` | `null` | `null` |
| `number` | a finite number. Never `NaN`, `Infinity`, or `-Infinity`. | `FiniteNumber` |
| `object` | an object that isn't `null` or an array. With schema field `fields` or `schema`, a plain object with those fields. With `values`, a plain object whose values all match. With `variants`, one of the variants. | `Record<string, unknown>`, the nested fields' type, `Record<string, V>`, or a union of the variants |
| `string` | a string | `string` |
| `symbol` | a symbol | `symbol` |
| `time` | a `Time` from `@toreda/time`: a function with `type` set to `'Time'` and `Time` methods. Plain objects like `{type: 'Time'}`, including any parsed from JSON, never match. | `TimeLike` |
| `uint` | a finite integer, `0` or greater | `UInt` |
| `undefined` | `undefined` | `undefined` |
| `url` | an absolute `http` or `https` URL, with the same rules as `verifyUrl`. Surrounding whitespace fails. | `Url` |
| `uuid` | an RFC 9562 UUID, or the nil or max UUID. Letter case is ignored. | `Uuid` |

## Operators
A type spec is a type name with optional operators:

* `type[]` matches an array where every item matches `type`. Empty arrays match. Arrays can't be nested, so `int[][]` is not a type spec.
* `type?` also matches `undefined`. In schemas, it makes the field optional.
* `type[]?` matches an array of `type`, or `undefined`.

`|` joins specs into a union, like `'string | null'`: the value must match at least one member. Each member has its own operators, and spaces around `|` are optional. Unions work everywhere a type spec does: schema fields, `is.type`, `must.match.type`, `must.havePropertyWithType`, and `valueIsType`. In TypeScript, a misspelled member is a compile error that names it.

`TypeSpec` is the type of a spec. Schemas also accept their custom type names, with the same operators.

## Checking types directly
`valueIsType(value, spec)` checks a value against a type spec, and `valueTypeSupported(spec)` checks that a spec is valid:

```typescript
import {valueIsType, valueTypeSupported} from '@toreda/verify';

valueIsType([1, 2], 'int[]'); // true
valueIsType(undefined, 'string?'); // true
valueIsType(null, 'string | null'); // true
valueTypeSupported('float'); // false
valueTypeSupported('string | float'); // false
```

Unsupported type names never match, and a union with an unsupported or empty member never matches. In rules, `type` always fails for them, even with `not`.
