/**
 * Determine if value is odd.
 * @param			value
 *
 * @category Matcher Predicate Functions
 */
export function odd(value: unknown): boolean {
	if (typeof value !== 'number') {
		return false;
	}

	if (!isFinite(value)) {
		return false;
	}

	return value % 2 !== 0;
}
