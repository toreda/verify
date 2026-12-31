import {isNumber} from '../is/number';

/**
 * Determine if value's type matches `type`, a `typeof` name or an array type like `string[]`.
 * `NaN` is excluded: `number` only matches usable numbers, so `NaN`, `Infinity`, and
 * `-Infinity` don't match it.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param			value
 * @param			type
 *
 * @category Matcher Predicate Functions
 */
export function matchesType(value: unknown, type: string): boolean {
	if (type.endsWith('[]')) {
		return Array.isArray(value);
	}

	if (type === 'number') {
		return isNumber(value);
	}

	return typeof value === type;
}
