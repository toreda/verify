import {isInt} from '../int';
import {type NegativeInt} from '../../number/brand';

/**
 * Determine if `value` is a negative integer: an integer less than `0`.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Value to check.
 *
 * @category Number Predicates
 */
export function isNegativeInt(value: unknown): value is NegativeInt {
	return isInt(value) && value < 0;
}
