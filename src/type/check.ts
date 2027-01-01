import {isInt} from '../is/int';
import {isIterable} from '../is/iterable';
import {isNumber} from '../is/number';
import {isUInt} from '../is/uint';
import {isUrl} from '../is/url';
import {isDate} from '../is/date';
import {isEmail} from '../is/email';
import {isIsoDate} from '../is/iso/date';
import {isIsoDateTime} from '../is/iso/date/time';
import {isUuid} from '../is/uuid';
import {type TypeName} from './name';

/**
 * Methods a `Time` from `@toreda/time` must have, matching the methods `TimeLike` declares.
 */
const timeMethods = ['units', 'set', 'add', 'sub', 'asMilliseconds'] as const;

/**
 * Determine if `value` is a `Time` from `@toreda/time`: a function with `type` set to `'Time'` and
 * the methods `TimeLike` declares. Checked by shape so the package isn't needed. Values parsed
 * from JSON can't contain functions, so they never match, even `{type: 'Time'}`.
 * @param value		Value to check.
 */
function isTimeLike(value: unknown): boolean {
	if (typeof value !== 'function') {
		return false;
	}

	const time = value as unknown as Record<string, unknown>;
	return time.type === 'Time' && timeMethods.every((method) => typeof time[method] === 'function');
}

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
			return isTimeLike(value);
		case 'uint':
			return isUInt(value);
		case 'undefined':
			return value === undefined;
		case 'url':
			return isUrl(value);
		case 'date':
			return isDate(value);
		case 'email':
			return isEmail(value);
		case 'isodate':
			return isIsoDate(value);
		case 'isodatetime':
			return isIsoDateTime(value);
		case 'uuid':
			return isUuid(value);
	}
}
