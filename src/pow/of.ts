import {isNumberFinite} from '../is/number/finite';

/**
 * Determine if `value` arg is a power of `base` arg: `base` raised to a whole number exponent,
 * 0 or greater. `1` is a power of every base. Negative bases work, so `-8` is a power of `-2`.
 * `NaN` is excluded: returns `false` when `value` or `base` is `NaN` or infinite.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Value to check.
 * @param base		Base that `value` must be a power of.
 *
 * @category Matcher Predicate Functions
 */
export function powOf(value: unknown, base: number): boolean {
	if (!isNumberFinite(value) || !isNumberFinite(base)) {
		return false;
	}

	// base^0
	if (value === 1) {
		return true;
	}

	if (value === 0 || base === 0) {
		return value === 0 && base === 0;
	}

	const absBase = Math.abs(base);
	if (absBase === 1) {
		return value === base;
	}

	// Logs only estimate the exponent. Rounding errors make them unusable as the answer:
	// Math.log(1000) / Math.log(10) is 2.9999999999999996.
	const exponent = Math.round(Math.log(Math.abs(value)) / Math.log(absBase));
	if (exponent < 1 || !Number.isSafeInteger(exponent)) {
		return false;
	}

	return powInt(base, exponent) === value;
}

/**
 * Raise `base` to a whole number `exponent` by squaring. Exact for integers when the result
 * fits in a safe integer, because each step's value is no larger than the result.
 */
function powInt(base: number, exponent: number): number {
	let result = 1;
	let square = base;
	let remaining = exponent;

	while (remaining > 0) {
		if (remaining % 2 === 1) {
			result *= square;
		}

		remaining = Math.floor(remaining / 2);
		if (remaining > 0) {
			square *= square;
		}
	}

	return result;
}
