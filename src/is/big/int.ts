
/**
 * Determine if value is a built-in JavaScript bigint type.
 *
 * @category Matcher Predicate Functions
 */
export function isBigInt(value: unknown): value is bigint {
	return typeof value === 'bigint';
}
