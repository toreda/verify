
import {isNumberComparable} from '../is/number/comparable';
import {isNumberFinite} from '../is/number/finite';

/**
 * Determine if chain value is less than `right` arg. Value must be a finite number. `right`
 * can be infinite.
 * @param 			value
 * @param 			right
 *
 * @category Matcher Predicate Functions
 */
export function lessThan(value: unknown, right: unknown): boolean {
	if (!isNumberFinite(value) || !isNumberComparable(right)) {
		return false;
	}

	return value < right;
}
