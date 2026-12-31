import {typeValue} from '../type/value';

export function booleanValue(fallback: boolean, ...values: unknown[]): boolean | null {
	return typeValue<boolean>(
		(value: unknown): value is boolean => {
			return typeof value === 'boolean';
		},
		fallback,
		...values
	);
}
