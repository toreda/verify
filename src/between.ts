import {isNumberComparable} from './is/number/comparable';
import {isNumberFinite} from './is/number/finite';

/**
 * Determine if `value` is strictly greater than `left` AND less than `right`. `value` must be a
 * finite number. `left` and `right` can be infinite, but not `NaN`.
 * `NaN` is excluded: returns `false` when `value`, `left`, or `right` is `NaN`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param			left
 * @param			value
 * @param			right
 *
 * @category Matcher Predicate Functions
 *
 * @example Value is in range
 * ```typescript
 * const a = 10;
 * const b = 20;
 * const value = 15;
 * // Result is true, - value is more than a and less than b.
 * const result = await between<number>(a, value, b);
 * ```
 * @example Value is not in range
 * ```typescript
 * const a = 0;
 * const b = 10;
 * const value = 20;
 * // Result is false - value is more than b.
 * const result = await between<number>(a, value, b);
 * ```
 * @example Value is not a number
 * ```typescript
 * const a = 0;
 * const b = 10;
 * const value = 'aaaa';
 * // Result is false - value fails the finite number check.
 * const result = await between<number>(a, value, b);
 * ```
 */
export async function between<ValueT>(left: number, value: ValueT, right: number): Promise<boolean> {
	if (!isNumberComparable(left) || !isNumberFinite(value) || !isNumberComparable(right)) {
		return false;
	}

	return value > left && value < right;
}
