import {isInt} from '../int';
import {type UInt} from '../../number/brand';

/**
 * Determine if value arg is a positive integer, but does not provide any additional
 * guarantees about value other than it is, or is not a positive integer.
 * `0` is a positive integer. `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and
 * `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Target value to be tested.
 * @returns			true	-	value is a positive integer.
 *					false	-	value is not a positive integer, but does not indicate what value is.
 *
 * @category Matcher Predicate Functions
 */
export function isIntPos(value?: unknown): value is UInt {
	if (!isInt(value)) {
		return false;
	}

	return value >= 0;
}
