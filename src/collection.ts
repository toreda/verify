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
 * Get the elements in a collection. `Map` elements are its values, not its keys.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function collectionItems(value: Collection): Iterable<unknown> {
	return value instanceof Map ? value.values() : (value as Iterable<unknown>);
}

/**
 * Get the number of elements in a collection.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function collectionSize(value: Collection): number {
	return 'size' in value ? value.size : value.length;
}
