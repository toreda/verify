import {schemaFieldValueType} from '../../schema/field/value/type';
import {verifySchemaFieldContent} from '../../verify/schema/field/content';

/** Types which can be checked. Built-in types without a content check aren't included. */
const SUPPORTED_TYPES: ReadonlySet<string> = new Set<string>([
	'array',
	'bigint',
	'BigInt',
	'boolean',
	'double',
	'float',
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
]);

/**
 * Determine if `typeName` is a type `valueIsType` can check.
 * @param typeName		Type name including any array `[]` and optional `?` operators.
 *
 * @category Matcher Predicate Functions
 */
export function valueTypeSupported(typeName: unknown): typeName is string {
	const type = schemaFieldValueType(typeName as string);
	if (!type) {
		return false;
	}

	return type.mustBeArray || type.allowUndefined
		? valueTypeSupported(type.typeId)
		: SUPPORTED_TYPES.has(type.typeId);
}

/**
 * Determine if value matches the named type. Uses the same type names and operators as
 * schema fields, and also supports `array`, `function`, `object`, and `symbol`.
 * `NaN` is excluded: `number` and numeric types like `int`, `float`, and `double` don't match
 * `NaN`, `Infinity`, or `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value
 * @param typeName		Type name. `type[]` requires every array item to match `type`. `type?` also
 *						matches `undefined`.
 *
 * @category Matcher Predicate Functions
 */
export function valueIsType(value: unknown, typeName: string): boolean {
	const type = schemaFieldValueType(typeName);
	if (!type) {
		return false;
	}

	if (type.allowUndefined && value === undefined) {
		return true;
	}

	if (type.mustBeArray) {
		if (!Array.isArray(value)) {
			return false;
		}

		// Not `every`, which skips empty slots in sparse arrays.
		for (const item of value) {
			if (!valueIsType(item, type.typeId)) {
				return false;
			}
		}

		return true;
	}

	if (type.allowUndefined) {
		return valueIsType(value, type.typeId);
	}

	switch (type.typeId) {
		case 'array':
			return Array.isArray(value);
		case 'function':
		case 'symbol':
			return typeof value === type.typeId;
		case 'object':
			return typeof value === 'object' && value !== null && !Array.isArray(value);
		default:
			return verifySchemaFieldContent(type.typeId, value);
	}
}
