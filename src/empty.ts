import {isSchemaDataObject} from './is/schema/data/object';

/**
 * Determines if value is considered 'empty' based on type.
 * @param 			value
 *
 * @remarks
 * Arrays are empty with 0 elements. strings are empty with 0 length and when trimming
 * a string produces a 0 length string. Maps and sets are empty with 0 size, and binary data
 * with 0 bytes. Objects are empty when equivalent to `{}` where the object has no keys defined.
 * Unsupported types like numbers, booleans, symbols, dates, etc which have no 'empty'
 * equivalent always return `false`.
 *
 * @example
 * empty<string>('') -> true
 * @example
 * empty<string[]>([]) -> true
 * @example
 * empty<string>('word') -> false
 * @category Matcher Predicate Functions
 */
export function empty<ValueT>(value?: ValueT | null): boolean {
	if (value === undefined || value === null) {
		return false;
	}

	if (typeof value === 'string') {
		return value.trim().length === 0;
	}

	if (typeof value !== 'object') {
		return false;
	}

	if (Array.isArray(value)) {
		return value.length === 0;
	}

	if (value instanceof Map || value instanceof Set) {
		return value.size === 0;
	}

	if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) {
		return value.byteLength === 0;
	}

	// Built-in types like Date and Promise never have keys, but aren't empty objects.
	if (!isSchemaDataObject(value)) {
		return false;
	}

	return Object.keys(value).length === 0;
}
