
/**
 * Determine if value is a strict boolean type. Does not return true for
 * otherwise truthy non-boolean values.
 * @param 			value
 *
 * @category Matcher Predicate Functions
 */
export function isBoolean(value?: unknown): value is boolean {
	return value === true || value === false;
}
