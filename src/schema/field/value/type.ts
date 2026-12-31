
import {type SchemaFieldType} from '../type';

/**
 * Field type parsed from a single element in schema field types.
 *
 * @remarks
 * Field type names are parsed because short hand types are allowed to simplify schemas.
 * The optional operator `?` must be the LAST character in the type string. The array
 * operator `[]` comes before it when both are used, e.g. `string[]?`.
 *
 * @category Schema Fields
 */
export interface SchemaFieldValueType<DataT = unknown> {
	/** Is `undefined` a valid field value in addition to `typeId`? */
	allowUndefined: boolean;
	/** Is `null` allowed in addition to `typeId`? */
	allowNull: boolean;
	/** Does type need to be an array of `typeId` items? */
	mustBeArray: boolean;
	/** Parsed field type value. */
	typeId: SchemaFieldType<DataT>;
}

/**
 * Parse a single field type string.
 *
 * @category Schema Fields
 */
export function schemaFieldValueType<DataT>(type?: string): SchemaFieldValueType<DataT> | null {
	if (typeof type !== 'string') {
		return null;
	}

	if (type.trim() === '') {
		return null;
	}

	const result: SchemaFieldValueType<DataT> = {
		allowUndefined: false,
		mustBeArray: false,
		allowNull: false,
		typeId: 'none'
	};

	let value = type;

	if (type.endsWith('?')) {
		value = value.slice(0, -1);
		result.allowUndefined = true;
	}

	// Check the remaining value, not the original type string, so `type[]?` parses
	// as an optional array.
	if (value.endsWith('[]')) {
		value = value.slice(0, -2);
		result.mustBeArray = true;
	}

	// TODO: Add typecheck here.
	result.typeId = value;

	return result;
}
