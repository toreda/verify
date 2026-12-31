/**
 * Determine if provided value arg is an array.
 * @param			value
 *
 * @category Matcher Predicate Functions
 */
export function isArray(value: unknown): value is unknown[] {
	return Array.isArray(value);
}
