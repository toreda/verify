import {isIntPos} from '../int/pos';
import {isNumberFinite} from '../number/finite';
import {type PrimeInt} from '../../number/brand';

/**
 * Determine if provided value arg is a number and a prime number.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param 			value
 * @returns
 *
 * @category Matcher Predicate Functions
 */
export function isPrimeInt(value: unknown): value is PrimeInt {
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
