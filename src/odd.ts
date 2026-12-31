/**
 * Determine if value is odd.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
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
