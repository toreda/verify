
/**
 *
 * @param			value
 * @param			type
 *
 * @category Matcher Predicate Functions
 */
export function matchesType(value: unknown, type: string): boolean {
	if (type.endsWith('[]')) {
		return Array.isArray(value);
	}

	return typeof value === type;
}
