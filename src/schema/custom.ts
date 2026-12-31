import {type Result} from '../result';
import {type StandardSchemaV1} from '../standard/schema';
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
	verifyAt(data: unknown, at: SchemaAt): Result<OutputT>;
}

/**
 * Custom types a schema's fields can use, keyed by type name. Field types use their names
 * like built-in ones, including operators, e.g. `'address'`, `'address[]'`, or `'email?'`.
 *
 * @category Schemas
 */
export interface SchemaCustom {
	/** Schemas which verify nested objects. */
	readonly schemas?: {readonly [name: string]: CustomSchema};
	/** Functions which verify any value. */
	readonly verifiers?: {readonly [name: string]: CustomTypeVerifier};
}

/**
 * Custom type names in `CustomT`.
 *
 * @category Schemas
 */
export type SchemaCustomName<CustomT extends SchemaCustom> =
	| Extract<keyof NonNullable<CustomT['schemas']>, string>
	| Extract<keyof NonNullable<CustomT['verifiers']>, string>;

/**
 * Where a schema is verifying: the root schema's name, the path from it, and the flags.
 * @internal
 */
export interface SchemaAt {
	root: string;
	path: (string | number)[];
	flags?: SchemaVerifyFlags;
}
