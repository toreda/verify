
import {isNumberFinite} from '../is/number/finite';

/**
 * Determine if `value` arg is a power of `pow` arg.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function powOf(value: unknown, exponent: number): boolean {
	if (!isNumberFinite(value) || !isNumberFinite(exponent)) {
		return false;
	}

	if (value === 1) {
		return exponent === 1;
	}

	return (Math.log(value) / Math.log(exponent)) % 1 === 0;
}
