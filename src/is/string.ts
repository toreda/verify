/**
 * Determine if `value` is a string primitive of length 0 or greater.
 * @param value		Value to check.
 *
 * @category Matcher Predicate Functions
 */
export function isString(value: unknown): value is string {
	return typeof value === 'string';
}
