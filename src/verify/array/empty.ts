import {isArray} from '../../is/array';
import {type Result, resultOk, resultFail} from '../../result';

/**
 * Verify Array is Empty
 *
 * Determine whether value is an array and if so, whether it's empty.
 * @param value		Value to be verified as an empty array.
 *
 * @category Verifiers
 */
export function verifyArrayEmpty<ValueT>(value: unknown | unknown[]): Result<ValueT[]> {
	if (value === undefined || value === null) {
		return resultFail('missing');
	}

	if (!isArray(value)) {
		return resultFail('bad_format');
	}

	const arr = value as ValueT[];
	if (arr.length > 0) {
		return resultFail('not_empty');
	}

	return resultOk(arr);
}
