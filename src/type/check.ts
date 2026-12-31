import {isInt} from '../is/int';
import {isIterable} from '../is/iterable';
import {isNumber} from '../is/number';
import {isUInt} from '../is/uint';
import {isUrl} from '../is/url';
import {type TypeName} from './name';

/**
 * Determine if `value` matches the built-in type `name`. `name` has no operators.
 * @param name		Built-in type name.
 * @param value		Value to check.
 */
export function typeCheck(name: TypeName, value: unknown): boolean {
	switch (name) {
		case 'array':
			return Array.isArray(value);
		case 'bigint':
		case 'boolean':
		case 'function':
		case 'string':
		case 'symbol':
			return typeof value === name;
		case 'int':
			return isInt(value);
		case 'iterable':
			return isIterable(value);
		case 'null':
			return value === null;
		case 'number':
			return isNumber(value);
		case 'object':
			return typeof value === 'object' && value !== null && !Array.isArray(value);
		case 'time':
			// `Time` objects from `@toreda/time` have `type` set to 'Time'. Checked by shape so the
			// package isn't needed.
			return typeof value === 'object' && value !== null && (value as {type?: unknown}).type === 'Time';
		case 'uint':
			return isUInt(value);
		case 'undefined':
			return value === undefined;
		case 'url':
			return isUrl(value);
	}
}
