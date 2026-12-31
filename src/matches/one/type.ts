import {isNumber} from '../../is/number';
import type {Primitive} from '@toreda/shared-types';

/**
 * Determine if value's type matches a primitive or other typename provided by caller.
 * Will return false when the `types` arg is not provided, or is an empty array. Returns
 * immediately when a value in `types` matches the type of value.
 * `NaN` is excluded: `number` only matches usable numbers, so `NaN`, `Infinity`, and
 * `-Infinity` don't match it.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param			value
 * @param			types
 *
 * @category Matcher Predicate Functions
 */
export function matchesAnyType(value: unknown, types?: Primitive[]): boolean {
	if (!Array.isArray(types)) {
		return false;
	}

	// `number` means a usable number. NaN and infinite numbers don't match it.
	const valueType = typeof value === 'number' && !isNumber(value) ? null : typeof value;
	for (const type of types) {
		if (valueType === type) {
			return true;
		}
	}

	return false;
}
