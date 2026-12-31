
import {isNumberFinite} from './number/finite';

/**
 * Determines whether `value` is an unsigned int value.
 *
 * @param 			value
 *
 * @category Matcher Predicate Functions
 */
export function isUInt(value?: unknown): boolean {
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
