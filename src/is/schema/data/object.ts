
import {type SchemaData} from '../../../schema/data';

/**
 * Perform basic tests to determine if `value` is safe to perform `SchemaData`
 * operations on and provides type hint.
 * @param value
 *
 * @category Schemas
 */
export function isSchemaDataObject<DataT>(
	value: unknown | DataT | SchemaData<DataT>
): value is SchemaData<DataT> {
	if (!value) {
		return false;
	}

	// Arrays are objects, but data objects cannot be an array.
	// Check for arrayness BEFORE checking typeof.
	if (Array.isArray(value)) {
		return false;
	}

	if (typeof value !== 'object') {
		return false;
	}

	// Plain objects and class instances are data objects. Built-in object types
	// like Date, Map, Set, and RegExp have their own tags and are not.
	return Object.prototype.toString.call(value) === '[object Object]';
}
