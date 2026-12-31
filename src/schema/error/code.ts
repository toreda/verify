
/**
 * Error & failure codes returned by schema functions.
 *
 * @category Schema Errors
 */
export type SchemaErrorCode =
	| 'empty_schema_object'
	| 'exception'
	| 'missing_argument'
	| 'missing_schema_data'
	| 'nonfunction_argument'
	| 'null_transform_output'
	| 'schema_field_mismatch'
	| string;
