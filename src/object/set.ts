/**
 * Set `key` on `target`. A `__proto__` key is defined as an own property instead of changing
 * the object's prototype.
 * @param target		Object to change.
 * @param key			Property name.
 * @param value			Property value.
 */
export function objectSet(target: Record<string, unknown>, key: string, value: unknown): void {
	if (key === '__proto__') {
		Object.defineProperty(target, key, {
			value: value,
			enumerable: true,
			writable: true,
			configurable: true
		});
		return;
	}

	target[key] = value;
}
