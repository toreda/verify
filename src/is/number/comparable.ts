import {type ComparableNumber} from '../../number/brand';

/**
 * Determine if value is a number that others can be compared with. Allows infinite
 * values, which are valid limits. Rejects `NaN` because every comparison with it is false.
 * `NaN` is excluded: returns `false` for `NaN`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isNumberComparable(value: unknown): value is ComparableNumber {
	return typeof value === 'number' && !Number.isNaN(value);
}
