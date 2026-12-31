import {isUrl} from '../../../is/url';
import {isUInt} from '../../../is/uint';
import {isIterable} from '../../../is/iterable';
import {isInt} from '../../../is/int';
import type {SchemaFieldType} from '../../../schema/field/type';

/**
 * Determines if `value` conforms to the built-in schema type `type`. Doesn't check
 * whether the schema supports `type`. Types without a content check never match.
 *
 * `NaN` is excluded: `number` and numeric types like `int`, `float`, and `double` don't match
 * `NaN`, `Infinity`, or `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param type			Built-in type id without array or optional operators.
 * @param value			Value to check.
 *
 * @category Schema Fields
 */
export function verifySchemaFieldContent<DataT = unknown>(
	type: SchemaFieldType<DataT>,
	value: unknown
): value is DataT {
	if (typeof type !== 'string') {
		return false;
	}

	switch (type) {
		case 'null':
			return value === null;
		case 'bigint':
		case 'BigInt':
			return typeof value === 'bigint';
		case 'boolean':
			return typeof value === 'boolean';
		case 'double':
			return typeof value === 'number' && isFinite(value);
		case 'float':
			return typeof value === 'number' && isFinite(value);
		case 'int':
			return isInt(value);
		case 'iterable':
			return isIterable(value);
		case 'number':
			return typeof value === 'number' && isFinite(value);
		case 'string':
			return typeof value === 'string';
		case 'time':
			// `Time` objects from `@toreda/time` have `type` set to 'Time'. Checked by shape so the
			// package isn't needed.
			return typeof value === 'object' && value !== null && (value as {type?: unknown}).type === 'Time';
		case 'undefined':
			return value === undefined;
		case 'uint':
			return isUInt(value);
		case 'url':
			return isUrl(value);
		default:
			return false;
	}
}
