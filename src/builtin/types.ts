
import {type SchemaFieldType} from '../schema/field/type';

/**
 * Types supported by default in base schema class without a custom type.
 *
 * @category Schemas
 */
export function builtinTypes<InputT = unknown>(): SchemaFieldType<InputT>[] {
	return [
		'bigint',
		'bigint[]',
		'BigInt',
		'BigInt[]',
		'boolean',
		'boolean[]',
		'datetime',
		'datetime[]',
		'dbl',
		'dbl[]',
		'double',
		'double[]',
		'float',
		'float[]',
		'int',
		'int[]',
		'iterable',
		'iterable[]',
		'serialized',
		'serialized[]',
		'json',
		'json[]',
		'null',
		'null[]',
		'number',
		'number[]',
		'string',
		'string[]',
		'time',
		'time[]',
		'uint',
		'uint[]',
		'undefined',
		'undefined[]',
		'url',
		'url[]'
	];
}
