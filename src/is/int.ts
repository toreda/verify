import {isNumberFinite} from './number/finite';
import {type Int} from '../number/brand';

/**
 * Determine if value is an integer.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param 			value
 *
 * @category  Matcher Predicate Functions
 */
export function isInt(value?: unknown): value is Int {
	if (!isNumberFinite(value)) {
		return false;
	}

	return Math.floor(value) === value;
}
