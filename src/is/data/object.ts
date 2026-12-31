/**
 * Determine if `value` is a data object: a plain object or class instance. Arrays, `null`, and
 * built-in object types like `Date`, `Map`, `Set`, and `RegExp` are not.
 * @param value		Value to check.
 */
export function isDataObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return false;
	}

	// Plain objects and class instances are data objects. Built-in object types like Date,
	// Map, Set, and RegExp have their own tags and are not.
	return Object.prototype.toString.call(value) === '[object Object]';
}
