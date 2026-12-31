
/**
 * Determine if value is a number that others can be compared with. Allows infinite
 * values, which are valid limits. Rejects `NaN` because every comparison with it is false.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isNumberComparable(value: unknown): value is number {
	return typeof value === 'number' && !Number.isNaN(value);
}
