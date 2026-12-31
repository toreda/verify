/**
 * Type guard used by `typeValue` to decide whether a value is a valid `ValueT`.
 *
 * @category Validation Helpers
 */
export type TypeValueTest<ValueT = unknown> = (value: unknown) => value is ValueT;

/**
 * Get the first value in `values` that passes `testFn`, otherwise `fallback`. `fallback` is
 * checked with `testFn` too, so the result is always a valid `ValueT`, or `null` when neither
 * any value nor `fallback` passes. Also returns `null` when `testFn` is not a function, because
 * nothing can be checked.
 *
 * @param testFn		Type guard for valid values.
 * @param fallback		Returned when no value passes, if it passes `testFn` itself.
 * @param values		Values to check in order.
 *
 * @category Validation Helpers
 */
export function typeValue<ValueT = unknown>(
	testFn: TypeValueTest<ValueT>,
	fallback: ValueT,
	...values: unknown[]
): ValueT | null {
	if (typeof testFn !== 'function') {
		return null;
	}

	for (const value of values) {
		if (testFn(value) === true) {
			return value;
		}
	}

	return testFn(fallback) === true ? fallback : null;
}
