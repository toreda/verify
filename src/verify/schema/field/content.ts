
import {isDbl, isFloat, isUrl} from '@toreda/strong-types';
import {isUInt} from '../../../is/uint';
import {type Time} from '@toreda/time';
import {isIterable} from '../../../is/iterable';
import {isInt} from '../../../is/int';
import type {SchemaFieldType} from '../../../schema/field/type';

/**
 * Determines if `value` conforms to the built-in schema type `type`. Doesn't check
 * whether the schema supports `type`. Types without a content check never match.
 *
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
			return isDbl(value as number);
		case 'dbl':
			return isDbl(value as number);
		case 'float':
			return isFloat(value as number);
		case 'int':
			return isInt(value);
		case 'iterable':
			return isIterable(value);
		case 'number':
			return typeof value === 'number' && isFinite(value);
		case 'string':
			return typeof value === 'string';
		case 'time':
			return (value as Time)?.type === 'Time';
		case 'undefined':
			return value === undefined;
		case 'uint':
			return isUInt(value);
		case 'url':
			return isUrl(value as string);
		default:
			return false;
	}
}
