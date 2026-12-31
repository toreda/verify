/**
 * Determine number value is even.
 * @param			left
 *
 * @category Matcher Predicate Functions
 */
export function even(value: unknown): boolean {
	if (typeof value !== 'number') {
		return false;
	}

	if (!isFinite(value)) {
		return false;
	}

	return value % 2 === 0;
}
