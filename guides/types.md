# Type names
One list of type names is used everywhere types are named: schema fields, `is.type`, `must.match.type`, `must.match.atLeastOneType`, and `must.havePropertyWithType`. It's exported as `typeNames`, and `TypeName` is its type.

TypeScript types narrower than a TypeScript primitive are brands in verified output, like `Int` for `int`. Brands work anywhere their base type does, but a plain `number` isn't an `Int`, so values must be verified first. Input types use the plain type, like `number`.

| Name | Matches | TypeScript type |
| --- | --- | --- |
| `array` | any array. With schema field `items`, an array with those items. | `unknown[]`, or a tuple of the items' types |
| `bigint` | a `bigint` | `bigint` |
| `boolean` | `true` or `false`. No coercion. | `boolean` |
| `function` | a function | `(...args: never[]) => unknown` |
| `int` | a finite integer | `Int` |
| `iterable` | a string, array, `Map`, `Set`, or other iterable value | `Iterable<unknown>` |
| `null` | `null` | `null` |
| `number` | a finite number. Never `NaN`, `Infinity`, or `-Infinity`. | `FiniteNumber` |
| `object` | an object that isn't `null` or an array. With schema field `fields` or `schema`, a plain object with those fields. With `values`, a plain object whose values all match. | `Record<string, unknown>`, the nested fields' type, or `Record<string, V>` |
| `string` | a string | `string` |
| `symbol` | a symbol | `symbol` |
| `time` | a `Time` object from `@toreda/time` | `TimeLike` |
| `uint` | a finite integer, `0` or greater | `UInt` |
| `undefined` | `undefined` | `undefined` |
| `url` | an absolute `http` or `https` URL, with the same rules as `verifyUrl`. Surrounding whitespace fails. | `Url` |

## Operators
A type spec is a type name with optional operators:

* `type[]` matches an array where every item matches `type`. Empty arrays match. Arrays can't be nested, so `int[][]` is not a type spec.
* `type?` also matches `undefined`. In schemas, it makes the field optional.
* `type[]?` matches an array of `type`, or `undefined`.

`TypeSpec` is the type of a spec. Schemas also accept their custom type names, with the same operators.

## Checking types directly
`valueIsType(value, spec)` checks a value against a type spec, and `valueTypeSupported(spec)` checks that a spec is valid:

```typescript
import {valueIsType, valueTypeSupported} from '@toreda/verify';

valueIsType([1, 2], 'int[]'); // true
valueIsType(undefined, 'string?'); // true
valueTypeSupported('float'); // false
```

Unsupported type names never match. In rules, `type` always fails for them, even with `not`.
