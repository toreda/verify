
import {isInt} from '../is/int';

/**
 * Determine if value is a positive integer.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function positiveInteger(value: unknown): boolean {
	if (typeof value !== 'number') {
		return false;
	}

	// Strictly positive — zero is not a positive integer. Use `uint` for
	// non-negative integer checks.
	return isInt(value) && value > 0;
}
