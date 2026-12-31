import {isNumber} from './number';
import {isNumberComparable} from './number/comparable';
import {type FiniteNumber} from '../number/brand';

/**
 * Determine if `value` is strictly greater than `min` and less than `max`. `value` must be a
 * finite number. `min` and `max` can be `Infinity` or `-Infinity`, but not `NaN`.
 * `NaN` is excluded: returns `false` when `value`, `min`, or `max` is `NaN`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Value to check.
 * @param min		Lower limit. `value` must be greater.
 * @param max		Upper limit. `value` must be less.
 *
 * @category Number Predicates
 *
 * @example
 * ```typescript
 * isBetween(15, 10, 20); // true
 * isBetween(20, 10, 20); // false - limits are excluded.
 * isBetween('15', 10, 20); // false - not a number.
 * ```
 */
export function isBetween(value: unknown, min: number, max: number): value is FiniteNumber {
	if (!isNumber(value) || !isNumberComparable(min) || !isNumberComparable(max)) {
		return false;
	}

	return value > min && value < max;
}
