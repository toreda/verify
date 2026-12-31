
import type {Primitive} from '@toreda/shared-types';

/**
 * Determine if value's type matches a primitive or other typename provided by caller.
 * Will return false when the `types` arg is not provided, or is an empty array. Returns
 * immediately when a value in `types` matches the type of value.
 * @param			value
 * @param			types
 *
 * @category Matcher Predicate Functions
 */
export function matchesAnyType(value: unknown, types?: Primitive[]): boolean {
	if (!Array.isArray(types)) {
		return false;
	}

	const valueType = typeof value;
	for (const type of types) {
		if (valueType === type) {
			return true;
		}
	}

	return false;
}
