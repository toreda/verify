import {typeNullValue} from '../../type/value/null';

export function stringNullValue(fallback: string | null, ...values: unknown[]): string | null {
	return typeNullValue<string>(
		(value: unknown): value is string => {
			return typeof value === 'string';
		},
		fallback,
		...values
	);
}
