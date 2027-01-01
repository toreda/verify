import {type LogLike} from '@toreda/shared-types';
import {type TypeName} from '../type/name';
import {type SchemaFieldsCheck} from './check';
import {type SchemaCustom, type SchemaCustomBases, type SchemaCustomName} from './custom';
import {type SchemaFieldsOutput} from './infer';
import {type SchemaFields} from './fields';

/**
 * Options for creating a schema.
 *
 * @category Schemas
 */
export interface SchemaInit<FieldsT extends SchemaFields<string>, CustomT extends SchemaCustom, OutputT> {
	/** Schema name. Starts the path in error codes, e.g. `schemas:User.age|...`. */
	name: string;
	/**
	 * Fields keyed by field name. Each is a type spec like `'string'`, a union of type specs like
	 * `'string | null'`, or a config object like `{types: 'string?', defaultValue: 'x'}`.
	 */
	fields: FieldsT & SchemaFieldsCheck<FieldsT, TypeName | 'self' | SchemaCustomName<CustomT>>;
	/** Custom types the fields can use: schemas for nested objects and verifier functions. */
	custom?: CustomT & SchemaCustomBases<CustomT>;
	/**
	 * When `true`, input keys without a matching field fail verification with `unknown_field`.
	 * When `false`, they're ignored and left out of the output.
	 * @default true
	 */
	strict?: boolean;
	/**
	 * When `true`, verification checks every field, array item, and nested object and returns
	 * every error in `errors`. When `false`, it stops at the first error. `verify` flag
	 * `allErrors` overrides it for one call. Nested schemas use the root schema's setting.
	 * @default true
	 */
	allErrors?: boolean;
	/** Logger for exceptions thrown by custom verifiers and `transform`. */
	log?: LogLike | null;
	/**
	 * Maps verified field values to the output returned as `data`. Exceptions it throws fail
	 * verification with `exception`.
	 */
	transform?: (data: SchemaFieldsOutput<FieldsT, CustomT>) => OutputT;
}
