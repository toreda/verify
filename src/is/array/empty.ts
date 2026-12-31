
/**
 * Determine if `value` both an array and is empty.
 * @param			value
 * @returns			`true`	value is an array with length 0.
 *					`false`	value is not an array, or has is an array with 1 or
 *							more elements.
 *
 * @example
 * ```ts
 * const value: string[] = [];
 *
 * // Result is TRUE.
 * const result = isArrayEmpty(value);
 * ```
 * ```typescript
 * const value = 'one';
 *
 * // Result is FALSE.
 * const result = isArrayEmpty(value);
 * ```
 *
 * @category Matcher Predicate Functions
 */
export function isArrayEmpty(value: unknown | unknown[]): value is Array<unknown> {
	if (!Array.isArray(value)) {
		return false;
	}

	return value.length === 0;
}
