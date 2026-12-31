import {isNumberFinite} from './is/number/finite';
import {type FiniteNumber} from './number/brand';

/**
 * Value Divisible by
 *
 * Can 'value' be evenly divided into provided number.
 * `NaN` is excluded: returns `false` when `value` or `by` is `NaN` or infinite.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Number to be divided.
 * @param by		Number to divide value by.
 *
 * @category Matcher Predicate Functions
 *
 * @example Simple division
 * ```typescript
 * // Returns true.
 * const result = divisible(100, 10);
 * ```
 *
 * @example Division with remainder
 * ```typescript
 * // Returns false
 * const result = divisible(100, 10.5);
 * ```
 */
export function divisible(value: unknown, by: unknown): value is FiniteNumber {
	if (!isNumberFinite(value) || !isNumberFinite(by)) {
		return false;
	}

	return value % by === 0;
}
