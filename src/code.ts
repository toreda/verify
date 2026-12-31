/**
 * Error codes for typed error handling functions.
 *
 * @category Errors
 */
export type Code<CustomT = string> =
	| 'bad_arg_format'
	| 'bad_config'
	| 'bad_content'
	| 'bad_data'
	| 'bad_encoding'
	| 'bad_format'
	| 'empty_arg'
	| 'empty_array'
	| 'empty_config'
	| 'empty_object'
	| 'empty_string'
	| 'empty_value'
	| 'error'
	| 'exception'
	| 'missing_arg'
	| 'missing_argument'
	| 'missing_config'
	| 'missing_id'
	| 'missing_property'
	| 'missing_value'
	| 'missing'
	| 'not_authorized'
	| 'too_big'
	| 'too_long'
	| 'too_short'
	| 'too_small'
	| 'unknown_error'
	| 'unsupported_config'
	| 'unsupported_type'
	| 'unsupported_value'
	| 'unsupported_version'
	| CustomT;
