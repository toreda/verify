import {isInt} from '../int';
import {type PositiveInt} from '../../number/brand';

/**
 * Determine if `value` is a positive integer: an integer greater than `0`. `0` is not positive,
 * use `isUInt` to also accept `0`.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Value to check.
 *
 * @category Number Predicates
 */
export function isPositiveInt(value: unknown): value is PositiveInt {
	return isInt(value) && value > 0;
}
