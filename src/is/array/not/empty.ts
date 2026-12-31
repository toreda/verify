/**
 *
 * @param			value
 *
 * @category Matcher Predicate Functions
 */
export function isArrayNotEmpty(value: unknown): value is unknown[] {
	return Array.isArray(value) && value.length > 0;
}
