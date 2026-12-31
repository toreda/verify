import {isNumber} from '../number';
import {type FiniteNumber} from '../../number/brand';

/**
 * Determine if value is a finite number.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isNumberFinite(value: unknown): value is FiniteNumber {
	if (!isNumber(value)) {
		return false;
	}

	return Number.isFinite(value);
}
