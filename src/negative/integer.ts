import {isInt} from '../is/int';
import {type NegativeInt} from '../number/brand';

/**
 * Determine if value is a negative integer.
 * Negative integers are less than `0`.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function negativeInteger(value: unknown): value is NegativeInt {
	if (typeof value !== 'number') {
		return false;
	}

	return isInt(value) && value < 0;
}
