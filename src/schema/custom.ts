import {type Block} from '../block';
import {type Result} from '../result';
import {type Statement} from '../statement';
import {type TypeName} from '../type/name';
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
 * like built-in ones, including operators, e.g. `'address'`, `'address[]'`, `'phone?'`, or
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
	/**
	 * Types that narrow a built-in type, like `{phone: {base: 'string', rules: [...]}}`. Every
	 * `phone` is a `string`, but only strings that pass its rules are a `phone`. Fields infer them
	 * as brands, like `Branded<string, 'phone'>`, so a plain `string` isn't a `phone`.
	 */
	readonly types?: {readonly [name: string]: SchemaCustomType};
}

/**
 * Custom type that narrows a built-in type. A value must match `base`, then pass `rules`, then
 * pass `verify` when it's set.
 *
 * @category Schemas
 */
export interface SchemaCustomType {
	/**
	 * Type every value of this type also has: a built-in type, like `'string'` for a phone
	 * number, or another custom type in `types`, like `'phone'` for a mobile number. A custom base
	 * verifies the value first, and this type checks its output.
	 */
	readonly base: TypeName | (string & {});
	/** Rules a value of the base type must pass, written with a ruleset value. */
	readonly rules?: readonly Block<Statement<unknown>>[];
	/**
	 * Verifies a value that passed `base` and `rules`, and returns a `Result`. The data it returns
	 * is the verified value, so it can normalize values, like formatting a phone number.
	 */
	readonly verify?: CustomTypeVerifier;
}

/**
 * Values an enum can list. Values are compared like `Set` items.
 *
 * @category Schemas
 */
export type SchemaEnumValue = string | number | boolean | bigint;

/**
 * Checks that each custom type's `base` is a built-in type name or another custom type, so a
 * misspelled base is a compile error.
 * @internal
 */
export type SchemaCustomBases<CustomT> = CustomT extends {readonly types: infer TypesT}
	? {
			readonly types: {
				readonly [K in keyof TypesT]: {readonly base: TypeName | Exclude<keyof TypesT & string, K>};
			};
		}
	: unknown;

/**
 * Custom type names in `CustomT`.
 *
 * @category Schemas
 */
export type SchemaCustomName<CustomT extends SchemaCustom> =
	| Extract<keyof NonNullable<CustomT['schemas']>, string>
	| Extract<keyof NonNullable<CustomT['verifiers']>, string>
	| Extract<keyof NonNullable<CustomT['enums']>, string>
	| Extract<keyof NonNullable<CustomT['types']>, string>;

/**
 * Where a schema is verifying: the root schema's name, the path from it, and the flags.
 * @internal
 */
export interface SchemaAt {
	root: string;
	path: (string | number)[];
	flags?: SchemaVerifyFlags;
	/** Objects being verified on the way to this one, to find objects that contain themselves. */
	ancestors?: Set<object>;
	/** Most objects that can be nested, from the root's `maxDepth` flag. `0` is no limit. */
	maxDepth?: number;
}
