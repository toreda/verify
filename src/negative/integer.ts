
import {isInt} from '../is/int';

/**
 * Determine if value is a negative integer.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function negativeInteger(value: unknown): boolean {
	if (typeof value !== 'number') {
		return false;
	}

	return isInt(value) && value < 0;
}
