import {isInt} from '../is/int';
import {type UInt} from '../number/brand';

/**
 * Determine if value is a positive integer: an integer that is `0` or greater.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function positiveInteger(value: unknown): value is UInt {
	return isInt(value) && value >= 0;
}
