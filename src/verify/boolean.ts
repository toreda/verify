import {isBoolean} from '../is/boolean';
import {type Result, resultOk, resultFail} from '../result';

/**
 * Verifies that `value` is a boolean without type coercion.
 * @param 			value
 *
 * @category Matcher Predicate Functions
 */
export function verifyBoolean(value?: unknown): Result<boolean> {
	if (value === null || value === undefined) {
		return resultFail('missing');
	}

	if (!isBoolean(value)) {
		return resultFail('bad_value_type');
	}

	return resultOk(value);
}
