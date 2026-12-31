
import {Fate} from '@toreda/fate';
import {isBoolean} from '../is/boolean';

/**
 * Verifies that `value` is a boolean without type coercion.
 * @param 			value
 *
 * @category Matcher Predicate Functions
 */
export function verifyBoolean(value?: unknown): Fate<boolean> {
	const fate = new Fate<boolean>();

	if (value === null || value === undefined) {
		return fate.setErrorCode('missing');
	}

	if (!isBoolean(value)) {
		return fate.setErrorCode('bad_value_type');
	}

	fate.data = value;
	return fate.setSuccess(true);
}
