import {typeValue} from '../type/value';

export function stringValue(fallback: string, ...values: unknown[]): string | null {
	return typeValue<string>(
		(value: unknown): value is string => {
			return typeof value === 'string';
		},
		fallback,
		...values
	);
}
