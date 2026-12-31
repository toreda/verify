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
	'function',
	'int',
	'iterable',
	'null',
	'number',
	'object',
	'string',
	'symbol',
	'time',
	'uint',
	'undefined',
	'url'
] as const;

/**
 * Name of a built-in type.
 *
 * * `number` and `int` match finite numbers only, never `NaN` or infinite numbers.
 * * `uint` matches integers that are `0` or greater.
 * * `object` matches objects that aren't `null` or arrays.
 * * `iterable` matches strings, arrays, maps, sets, and other iterable values.
 * * `url` matches absolute `http` and `https` URLs, with the same rules as `verifyUrl`.
 * * `time` matches `Time` objects from `@toreda/time`.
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
