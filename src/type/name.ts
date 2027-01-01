/**
 * Every built-in type name, in one list used by `is.type`, `match.type`,
 * `match.atLeastOneType`, `havePropertyWithType`, and schema fields.
 *
 * @category Types
 */
export const typeNames = [
	'array',
	'bigint',
	'boolean',
	'date',
	'email',
	'function',
	'int',
	'isodate',
	'isodatetime',
	'iterable',
	'null',
	'number',
	'object',
	'string',
	'symbol',
	'time',
	'uint',
	'undefined',
	'url',
	'uuid'
] as const;

/**
 * Name of a built-in type.
 *
 * * `number` and `int` match finite numbers only, never `NaN` or infinite numbers.
 * * `uint` matches integers that are `0` or greater.
 * * `object` matches objects that aren't `null` or arrays.
 * * `iterable` matches strings, arrays, maps, sets, and other iterable values.
 * * `url` matches absolute `http` and `https` URLs, with the same rules as `verifyUrl`.
 * * `email`, `uuid`, `isodate`, and `isodatetime` match strings with the same rules as `isEmail`,
 *   `isUuid`, `isIsoDate`, and `isIsoDateTime`.
 * * `date` matches `Date` objects holding a real time, with the same rules as `isDate`.
 * * `time` matches a `Time` from `@toreda/time`, which is a function with `Time` methods. Plain
 *   objects like `{type: 'Time'}` never match.
 *
 * @category Types
 */
export type TypeName = (typeof typeNames)[number];

/**
 * A type name with optional operators: `type[]` is an array where every item matches `type`
 * (empty arrays match), and `type?` also matches `undefined`. Both can be used together as
 * `type[]?`. `NameT` adds custom type names, like those registered with a schema.
 *
 * @category Types
 */
export type TypeSpec<NameT extends string = TypeName> = NameT | `${NameT}[]` | `${NameT}?` | `${NameT}[]?`;

const TYPE_NAMES: ReadonlySet<string> = new Set<string>(typeNames);

/**
 * Determine if `value` is the name of a built-in type, without operators.
 * @param value		Value to check.
 *
 * @category Types
 */
export function isTypeName(value: unknown): value is TypeName {
	return typeof value === 'string' && TYPE_NAMES.has(value);
}
