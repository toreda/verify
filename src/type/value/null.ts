import {type TypeValueTest, typeValue} from '../../type/value';

/**
 * Same as `typeValue`, but `null` values are also accepted. Returns the first value in
 * `values` that is `null` or passes `testFn`, otherwise `fallback` when it is `null` or passes
 * `testFn`. Returns `null` when neither passes, and when `testFn` is not a function.
 *
 * @param testFn		Type guard for valid non-null values.
 * @param fallback		Returned when no value passes, if it is `null` or passes `testFn`.
 * @param values		Values to check in order.
 *
 * @category Validation Helpers
 */
export function typeNullValue<ValueT = unknown>(
	testFn: TypeValueTest<ValueT>,
	fallback: ValueT | null,
	...values: unknown[]
): ValueT | null {
	if (typeof testFn !== 'function') {
		return null;
	}

	return typeValue<ValueT | null>(
		(value: unknown): value is ValueT | null => {
			return value === null || testFn(value);
		},
		fallback,
		...values
	);
}
