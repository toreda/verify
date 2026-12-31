import {isInt} from '../int';
import {type NegativeInt} from '../../number/brand';

/**
 * Determine if value arg is a negative integer, but does not provide any additional
 * guarantees about value other than it is, or is not a negative integer.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Target value to be tested.
 * @returns			true	-	value is a negative integer.
 *					false	-	value is not a negative integer, but does not indicate what value is.
 *
 * @category Matcher Predicate Functions
 */
export function isIntNeg(value?: unknown): value is NegativeInt {
	if (!isInt(value)) {
		return false;
	}

	return value < 0;
}
