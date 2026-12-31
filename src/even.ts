/**
 * Determine number value is even.
 * `NaN` is excluded: returns `false` for `NaN`, `Infinity`, and `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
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
