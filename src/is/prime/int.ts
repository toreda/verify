
import {isIntPos} from '../int/pos';
import {isNumberFinite} from '../number/finite';

/**
 * Determine if provided value arg is a number and a prime number.
 * @param 			value
 * @returns
 *
 * @category Matcher Predicate Functions
 */
export function isPrimeInt(value: unknown): value is number {
	if (!isNumberFinite(value)) {
		return false;
	}

	if (value <= 1) {
		return false;
	}

	if (!isIntPos(value)) {
		return false;
	}

	const square = Math.sqrt(value);

	for (let i = 2; i <= square; i++) {
		if (value % i === 0) {
			return false;
		}
	}

	return true;
}
