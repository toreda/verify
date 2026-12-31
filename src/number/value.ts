import {isNumber} from '../is/number';
import {typeValue} from '../type/value';

/**
 * Get the first usable number in `values`, otherwise `fallback`. `NaN` and infinite numbers
 * are skipped.
 */
export function numberValue(fallback: number, ...values: unknown[]): number | null {
	return typeValue<number>(
		(value: unknown): value is number => {
			return isNumber(value);
		},
		fallback,
		...values
	);
}
