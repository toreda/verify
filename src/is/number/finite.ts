
import {isNumber} from '../number';

/**
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isNumberFinite(value: unknown): value is number {
	if (!isNumber(value)) {
		return false;
	}

	return Number.isFinite(value);
}
