import {isInt} from './int';
import {type Int} from '../number/brand';

/**
 * Determine if `value` is an even integer.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Value to check.
 *
 * @category Number Predicates
 */
export function isEven(value: unknown): value is Int {
	return isInt(value) && value % 2 === 0;
}
