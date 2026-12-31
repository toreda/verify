import {type FiniteNumber} from '../number/brand';

/**
 * Determine if value is a usable number: a `number` primitive that is finite. `NaN`,
 * `Infinity`, and `-Infinity` return `false` because calculations can't safely use them.
 * Type guard for `number`.
 * @param			value
 *
 * @category Matcher Predicate Functions
 */
export function isNumber(value: unknown): value is FiniteNumber {
	return typeof value === 'number' && Number.isFinite(value);
}
