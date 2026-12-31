/**
 * Determine if `value` is one of the values in `list`. Values are compared like `Set` items, so
 * objects only match themselves. `NaN` never matches. Type guard for the listed values, so a
 * list of literals narrows to their union.
 * @param value		Value to check.
 * @param list		Allowed values.
 *
 * @category Matcher Predicate Functions
 *
 * @example
 * ```typescript
 * isOneOf('admin', ['admin', 'member']); // true. Narrows to 'admin' | 'member'.
 * isOneOf('guest', ['admin', 'member']); // false
 * isOneOf(NaN, [NaN]); // false
 * ```
 */
export function isOneOf<const T>(value: unknown, list: readonly T[]): value is T {
	if (!Array.isArray(list) || Number.isNaN(value)) {
		return false;
	}

	return (list as readonly unknown[]).includes(value);
}
