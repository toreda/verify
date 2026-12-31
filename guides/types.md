# Type names
One list of type names is used everywhere types are named: schema fields, `is.type`, `must.match.type`, `must.match.atLeastOneType`, and `must.havePropertyWithType`. It's exported as `typeNames`, and `TypeName` is its type.

| Name | Matches | TypeScript type |
| --- | --- | --- |
| `array` | any array | `unknown[]` |
| `bigint` | a `bigint` | `bigint` |
| `boolean` | `true` or `false`. No coercion. | `boolean` |
| `function` | a function | `(...args: never[]) => unknown` |
| `int` | a finite integer | `number` |
| `iterable` | a string, array, `Map`, `Set`, or other iterable value | `Iterable<unknown>` |
| `null` | `null` | `null` |
| `number` | a finite number. Never `NaN`, `Infinity`, or `-Infinity`. | `number` |
| `object` | an object that isn't `null` or an array | `Record<string, unknown>` |
| `string` | a string | `string` |
| `symbol` | a symbol | `symbol` |
| `time` | a `Time` object from `@toreda/time` | `TimeLike` |
| `uint` | a finite integer, `0` or greater | `number` |
| `undefined` | `undefined` | `undefined` |
| `url` | an absolute `http` or `https` URL, with the same rules as `verifyUrl`. Surrounding whitespace fails. | `string` |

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
