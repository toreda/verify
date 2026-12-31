/**
 * Get the type string for a value to be displayed in tracers, debugging, or
 * other human readable formats.
 *
 * @param value			Get the type label for this value's type.
 *
 * @category Schemas
 *
 * @remarks
 * Identifying value types beyond JS native types is difficult without reflection.
 * Type labels are used to compare the value
 */
export function valueTypeLabel(value: unknown): string {
	if (value === null) {
		return 'null';
	}

	if (Array.isArray(value)) {
		if (value.length === 0) {
			return 'array';
		} else {
			return `${valueTypeLabel(value[0])}[]`;
		}
	}

	if (typeof value === 'object') {
		return 'object';
	}

	return typeof value;
}
