
import {isNumberFinite} from './is/number/finite';

/**
 * Value Divisible by
 *
 * Can 'value' be evenly divided into provided number.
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
export function divisible(value: unknown, by: unknown): value is number {
	if (!isNumberFinite(value) || !isNumberFinite(by)) {
		return false;
	}

	return value % by === 0;
}
