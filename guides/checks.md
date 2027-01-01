# Checks and predicates

## Checks
Checks verify one value and return a frozen `Result`. Read `ok` for the outcome, `data` for the verified value, and `errorCode` for the reason it failed. Checking `ok` narrows `data`. `data` is the value you passed, and it isn't frozen.

```typescript
import {verifyUrl} from '@toreda/verify';

const result = verifyUrl(input);
if (result.ok) {
	use(result.data); // string
} else {
	log(result.errorCode);
}
```

| Check | Passes when `value` is | Error codes |
| --- | --- | --- |
| `verifyArray(value, flags?)` | an array. Set `{allow: {empty: false}}` to reject empty arrays. | `missing`, `bad_format`, `empty` |
| `verifyArrayEmpty(value)` | an empty array | `missing`, `bad_format`, `not_empty` |
| `verifyBigInt(value)` | a `bigint` | `missing`, `bad_value_type` |
| `verifyBoolean(value)` | `true` or `false`. No coercion, so `1` fails. | `missing`, `bad_value_type` |
| `verifyStringId(name, value, flags?)` | a string ID. See below. | Codes with the ID name as their root |
| `verifyUrl(value, flags?)` | an absolute URL using an allowed scheme. See below. | `missing`, `bad_format`, `unsupported_value`, `too_short`, `too_long`, `bad_arg_format` |

### `verifyStringId`
Checks string IDs. The first argument names the ID in error codes. Values are trimmed before they're checked unless flag `notrim` is `true`, and empty values fail unless `allow.empty` is `true`. `allow.null` accepts `null`, and `length: {min, max}` sets length limits.

```typescript
verifyStringId('user_id', 'usr-a97x', {length: {min: 3, max: 32}});
// {ok: true, data: 'usr-a97x', errorCode: ''}
```

### `verifyUrl`
Only `http` and `https` are allowed unless flag `schemes` is set. Letter case and a trailing `:` are ignored in `schemes`.

* `http`, `https`, `ws`, `wss`, and `ftp` URLs need a host. URLs with other schemes, like `myapp:open` and `mailto:a@example.com`, don't.
* `http`, `https`, `ws`, `wss`, `ftp`, and `file` URLs need exactly `//` after the scheme, so `https:example.com` fails.
* Values with whitespace, control characters, or backslashes fail. Values are trimmed first unless flag `notrim` is `true`.
* Length is 1 to 2048 characters unless `length: {min, max}` is set.

Allowing `javascript` or `data` lets URLs run scripts when used as links.

```typescript
verifyUrl('https://www.toreda.com'); // ok
verifyUrl('javascript:alert(1)'); // errorCode 'unsupported_value'
verifyUrl('myapp://open?id=42', {schemes: ['https', 'myapp']}); // ok
```

## Predicates
Predicates return `true` or `false` and never throw. Most are type guards. Number predicates return `false` for `NaN`, `Infinity`, and `-Infinity`.

### Numbers
| Predicate | Returns `true` when `value` is | Narrows to |
| --- | --- | --- |
| `isNumber(value)` | a finite number | `FiniteNumber` |
| `isInt(value)` | an integer | `Int` |
| `isUInt(value)` | an integer, `0` or greater | `UInt` |
| `isPositiveInt(value)` | an integer greater than `0` | `PositiveInt` |
| `isNegativeInt(value)` | an integer less than `0` | `NegativeInt` |
| `isPrimeInt(value)` | a prime number | `PrimeInt` |
| `isEven(value)` / `isOdd(value)` | an even or odd integer | `Int` |
| `isBetween(value, min, max)` | greater than `min` and less than `max`. Limits can be infinite. | `FiniteNumber` |
| `isDivisibleBy(value, by)` | evenly divisible by `by`. `false` when `by` is `0`. | `FiniteNumber` |
| `isPowerOf(value, base)` | `base` raised to a whole number exponent, `0` or greater. `1` is a power of every base. | |
| `isBigInt(value)` | a `bigint` | `bigint` |

Number types are brands: a `PositiveInt` works anywhere a `number` does, and each brand works where the brands it's nested in are expected. `PrimeInt` → `PositiveInt` → `UInt` → `Int` → `FiniteNumber` → `ComparableNumber` → `number`, and `NegativeInt` → `Int`. A plain `number` must pass a predicate to become a brand.

### Comparisons
`greaterThan(value, right)`, `greaterThanOrEqualTo(value, right)`, `lessThan(value, right)`, and `lessThanOrEqualTo(value, right)` return `false` when `value` isn't a finite number or `right` isn't a number. `right` can be infinite.

`equalTo(left, right)` is like `===`, with no coercion. Arrays are equal when their items are, including nested arrays. `NaN` is never equal, even to `NaN`. Other objects are only equal to themselves.

`isOneOf(value, list)` returns `true` when `value` is one of the listed values, compared like `Set` items. `NaN` never matches. It narrows to the listed values, so a list of literals narrows to their union:

```typescript
const role: unknown = input.role;
if (isOneOf(role, ['admin', 'member'])) {
	role; // 'admin' | 'member'
}
```

### Strings
| Predicate | Returns `true` when `value` is |
| --- | --- |
| `isString(value)` | a string |
| `isStringNotEmpty(value)` | a string with at least one non-whitespace character |
| `isUrl(value)` | an absolute `http` or `https` URL, checked as-is like `verifyUrl(value, {notrim: true})`. Narrows to `Url`. |
| `isIpv4Addr(value)` | an IPv4 address |
| `isIpv6Addr(value)` | an IPv6 address |
| `isHtml5Tag(value)` | an HTML5 tag name. Letter case is ignored, surrounding whitespace is not. Narrows to `Html5Tag`. |

### Formats
Each has a matching [type name](types.md) and [matcher](rulesets.md#strings), and narrows to a brand, so a plain `string` isn't an `Email`. Values are checked as they are: surrounding whitespace fails.

| Predicate | Returns `true` when `value` is | Narrows to |
| --- | --- | --- |
| `isEmail(value)` | an email address, with the rules browsers use for `<input type="email">`, and at most 64 characters before the `@` and 254 in all. Domains without a dot, like `localhost`, pass. International domains must use their `xn--` form. | `Email` |
| `isUuid(value)` | a UUID as defined by RFC 9562, with a version from 1 to 8 and the RFC variant, or the nil or max UUID. Letter case is ignored. Braces and `urn:uuid:` fail. | `Uuid` |
| `isIsoDate(value)` | a `YYYY-MM-DD` string naming a real date, so `'2023-02-29'` fails | `IsoDate` |
| `isIsoDateTime(value)` | an RFC 3339 date and time string, like `'2024-02-29T13:45:00.123+02:00'`. The offset (`Z` or `+HH:MM`) and seconds are required, `T` and `Z` are uppercase, and leap seconds fail. `toISOString` output always passes. | `IsoDateTime` |
| `isDate(value)` | a `Date` object holding a real time, including Dates from other realms. `new Date('x')` fails. | `Date` |

### Collections and other values
| Predicate | Returns `true` when `value` is |
| --- | --- |
| `isArray(value)` | an array |
| `isArrayEmpty(value)` | an empty array |
| `isArrayNotEmpty(value)` | an array with at least one item |
| `isIterable(value)` | iterable, like a string, array, `Map`, `Set`, or generator |
| `isEmpty(value)` | an empty or whitespace-only string, an empty array, `Map`, `Set`, or binary data, or an object without keys |
| `isBoolean(value)` | `true` or `false` |
| `isTruthy(value)` | truthy |
