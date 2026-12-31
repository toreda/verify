import {isNumberFinite} from './number/finite';
import {type UInt} from '../number/brand';

/**
 * Determines whether `value` is an unsigned int value.
 *
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param 			value
 *
 * @category Matcher Predicate Functions
 */
export function isUInt(value?: unknown): value is UInt {
	if (typeof value !== 'number') {
		return false;
	}

	if (!isNumberFinite(value)) {
		return false;
	}

	if (value < 0) {
		return false;
	}

	return Math.floor(value) === value;
}
