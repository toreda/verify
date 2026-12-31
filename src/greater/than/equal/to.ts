import {isNumberComparable} from '../../../is/number/comparable';
import {isNumberFinite} from '../../../is/number/finite';

/**
 * Determines whether left >= right. Returns false when left is not a finite
 * number or right is not a number. Right can be infinite.
 * `NaN` is excluded: returns `false` when `left` or `right` is `NaN`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param			left
 * @param			right
 *
 * @category Matcher Predicate Functions
 */
export function greaterThanEqualTo(left: unknown, right: unknown): boolean {
	if (!isNumberFinite(left) || !isNumberComparable(right)) {
		return false;
	}

	return left >= right;
}
