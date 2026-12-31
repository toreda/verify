/**
 * Values whose contents are checked by `contains` rules.
 *
 * @category Matcher Predicate Functions
 */
export type Collection = readonly unknown[] | ReadonlySet<unknown> | ReadonlyMap<unknown, unknown>;

/**
 * Determine if value is an array, `Set`, or `Map`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isCollection(value: unknown): value is Collection {
	return Array.isArray(value) || value instanceof Set || value instanceof Map;
}

/**
 * Get the elements in a collection. `Map` elements are its values, not its keys. Returns `null`
 * when `value` is not an array, `Set`, or `Map`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function collectionItems(value: unknown): Iterable<unknown> | null {
	if (!isCollection(value)) {
		return null;
	}

	return value instanceof Map ? value.values() : value;
}

/**
 * Get the number of elements in a collection. Returns `null` when `value` is not an array,
 * `Set`, or `Map`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function collectionSize(value: unknown): number | null {
	if (!isCollection(value)) {
		return null;
	}

	return 'size' in value ? value.size : value.length;
}
