import {isNumber} from '../number';
import {type FiniteNumber} from '../../number/brand';

/**
 * Determine if `value` divides evenly by `by`. Returns `false` when `by` is `0`.
 * `NaN` is excluded: returns `false` when `value` or `by` is `NaN` or infinite.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Number to be divided.
 * @param by		Number to divide value by.
 *
 * @category Number Predicates
 *
 * @example Simple division
 * ```typescript
 * // Returns true.
 * const result = isDivisibleBy(100, 10);
 * ```
 *
 * @example Division with remainder
 * ```typescript
 * // Returns false
 * const result = isDivisibleBy(100, 10.5);
 * ```
 */
export function isDivisibleBy(value: unknown, by: unknown): value is FiniteNumber {
	if (!isNumber(value) || !isNumber(by) || by === 0) {
		return false;
	}

	return value % by === 0;
}
