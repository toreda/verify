
import {type Transformed} from '../transformed';

/**
 * Set `key` to `value` as an own property of `target`.
 *
 * @remarks
 * Plain assignment to the key `__proto__` replaces the target's prototype instead
 * of creating a property.
 *
 * @param target
 * @param key
 * @param value
 *
 * @category Schema Transforms
 */
export function transformedSet(target: Transformed, key: string, value: unknown): void {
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
