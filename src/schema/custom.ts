import {type Result} from '../result';
import {type StandardSchemaV1} from '../standard/schema';
import {type SchemaResult} from './result';
import {type SchemaVerifyFlags} from './verify/flags';

/**
 * Verifies values of a custom type. Returns a `Result` with the verified value, built with
 * `resultOk(value)` or `resultFail(errorCode)`.
 *
 * @category Schemas
 */
export type CustomTypeVerifier<DataT = unknown> = (value: unknown) => Result<DataT>;

/**
 * Schema used as a custom type. Any `Schema` works.
 *
 * @category Schemas
 */
export interface CustomSchema<InputT = unknown, OutputT = unknown> extends StandardSchemaV1<InputT, OutputT> {
	/** @internal */
	verifyAt(data: unknown, at: SchemaAt): SchemaResult<OutputT>;
}

/**
 * Custom types a schema's fields can use, keyed by type name. Field types use their names
 * like built-in ones, including operators, e.g. `'address'`, `'address[]'`, `'email?'`, or
 * `'role?'`.
 *
 * @category Schemas
 */
export interface SchemaCustom {
	/** Schemas which verify nested objects. */
	readonly schemas?: {readonly [name: string]: CustomSchema};
	/** Functions which verify any value. */
	readonly verifiers?: {readonly [name: string]: CustomTypeVerifier};
	/**
	 * Lists of allowed values, like `{role: ['admin', 'member']}`. A value must be one of the
	 * listed values, and the field's type is their union, like `'admin' | 'member'`.
	 */
	readonly enums?: {readonly [name: string]: readonly SchemaEnumValue[]};
}

/**
 * Values an enum can list. Values are compared like `Set` items.
 *
 * @category Schemas
 */
export type SchemaEnumValue = string | number | boolean | bigint;

/**
 * Custom type names in `CustomT`.
 *
 * @category Schemas
 */
export type SchemaCustomName<CustomT extends SchemaCustom> =
	| Extract<keyof NonNullable<CustomT['schemas']>, string>
	| Extract<keyof NonNullable<CustomT['verifiers']>, string>
	| Extract<keyof NonNullable<CustomT['enums']>, string>;

/**
 * Where a schema is verifying: the root schema's name, the path from it, and the flags.
 * @internal
 */
export interface SchemaAt {
	root: string;
	path: (string | number)[];
	flags?: SchemaVerifyFlags;
}
