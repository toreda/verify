
/**
 * Determine if value has the named property, even when the property's value is `undefined`.
 * Includes properties inherited from a class, like getters. Ignores the ones every object
 * has, like `toString`, unless value defines its own.
 * @param value
 * @param name
 *
 * @category Matcher Predicate Functions
 */
export function hasProperty(value: unknown, name: PropertyKey): boolean {
	if (value === undefined || value === null) {
		return false;
	}

	if (Object.hasOwn(value, name)) {
		return true;
	}

	let curr: unknown = Object.getPrototypeOf(value);
	while (curr !== null && curr !== undefined && !isRootPrototype(curr)) {
		if (Object.hasOwn(curr, name)) {
			return true;
		}

		curr = Object.getPrototypeOf(curr);
	}

	return false;
}

/**
 * Not compared to `Object.prototype` because objects created in another realm, like an
 * iframe or `vm` context, have a different one.
 */
function isRootPrototype(value: object): boolean {
	return Object.getPrototypeOf(value) === null && Object.hasOwn(value, 'isPrototypeOf');
}

/**
 * Determine if value can be used as a property name: a string, number, or symbol.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isPropertyKey(value: unknown): value is PropertyKey {
	return typeof value === 'string' || typeof value === 'number' || typeof value === 'symbol';
}
