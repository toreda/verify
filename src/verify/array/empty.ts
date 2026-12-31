
import {Fate} from '@toreda/fate';
import {isArray} from '../../is/array';

/**
 * Verify Array is Empty
 *
 * Determine whether value is an array and if so, whether it's empty.
 * @param value		Value to be verified as an empty array.
 *
 * @category Verifiers
 */
export function verifyArrayEmpty<ValueT>(value: unknown | unknown[]): Fate<ValueT[]> {
	const fate = new Fate<ValueT[]>();

	if (value === undefined || value === null) {
		return fate.setErrorCode('missing');
	}

	if (!isArray(value)) {
		return fate.setErrorCode('bad_format');
	}

	const arr = value as ValueT[];
	if (arr.length > 0) {
		return fate.setErrorCode('not_empty');
	}

	fate.data = arr;
	return fate.setSuccess(true);
}
