
/**
 * Built-in types supported by schema fields.
 *
 * @category Schema Fields
 */
export type SchemaFieldType<DataT = unknown> =
	| 'bigint[]'
	| 'bigint'
	| 'BigInt'
	| 'BigInt[]'
	| 'boolean'
	| 'boolean[]'
	| 'datetime'
	| 'datetime[]'
	| 'double'
	| 'double[]'
	| 'dbl'
	| 'dbl[]'
	| 'float'
	| 'float[]'
	| 'json'
	| 'json[]'
	| 'iterable'
	| 'iterable[]'
	| 'serialized'
	| 'serialized[]'
	| 'int'
	| 'int[]'
	| 'null'
	| 'null[]'
	| 'number'
	| 'number[]'
	| 'string'
	| 'string[]'
	| 'uint'
	| 'uint[]'
	| 'undefined'
	| 'undefined[]'
	| 'url'
	| 'url[]'
	| 'time'
	| 'time[]'
	| 'none'
	| string
	| Extract<keyof DataT, string>;
