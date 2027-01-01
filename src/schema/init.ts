import {type LogLike} from '@toreda/shared-types';
import {type TypeName} from '../type/name';
import {type SchemaFieldsCheck} from './check';
import {type SchemaCheck} from './checks';
import {type SchemaCustom, type SchemaCustomBases, type SchemaCustomName} from './custom';
import {type SchemaFieldsOutput} from './infer';
import {type SchemaFields} from './fields';

/**
 * Options for creating a schema. Without type arguments, `SchemaInit` is a definition whose
 * fields aren't known to TypeScript, like one loaded from a file: create it with
 * `Schema.create`, which checks it and doesn't throw.
 *
 * @category Schemas
 */
export interface SchemaInit<
	FieldsT extends SchemaFields<string> = SchemaFields<string>,
	CustomT extends SchemaCustom = SchemaCustom,
	OutputT = unknown
> {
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
	/**
	 * Most errors one `verify` call collects before it stops, so input with many invalid values
	 * can't make the result, or the work to build it, grow without limit. Counts every error in
	 * the result, including ones in nested objects, which use the root schema's limit. Failed
	 * results have `truncated`, which is `true` when the limit left errors out. `0` is no limit.
	 * `verify` flag `maxErrors` overrides it for one call. Has no effect when `allErrors` is
	 * `false`.
	 * @default 1000
	 */
	maxErrors?: number;
	/**
	 * Checks of the verified fields together, for rules no single field can express, like
	 * `{name: 'passwords_match', path: ['confirm'], check: (data) => data.password === data.confirm}`.
	 * They run after every field passes, so `data` has the fields' types, and before `transform`.
	 * Every check runs, and each that fails adds an error with code `check_failed:<name>`.
	 */
	checks?: readonly SchemaCheck<SchemaFieldsOutput<FieldsT, CustomT>>[];
	/** Logger for exceptions thrown by custom verifiers, `checks`, and `transform`. */
	log?: LogLike | null;
	/**
	 * Maps verified field values to the output returned as `data`. Exceptions it throws fail
	 * verification with `exception`.
	 */
	transform?: (data: SchemaFieldsOutput<FieldsT, CustomT>) => OutputT;
}
