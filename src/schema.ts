import {type LogLike} from '@toreda/shared-types';
import {CustomTypes} from './custom/types';
import {isDataObject} from './is/data/object';
import {objectSet} from './object/set';
import Defaults from './defaults';
import {isResult, resultOk} from './result';
import {
	type CustomSchema,
	type SchemaAt,
	type SchemaCustom,
	type SchemaCustomName,
	type SchemaEnumValue
} from './schema/custom';
import {schemaError} from './schema/error';
import {SchemaField} from './schema/field';
import {type SchemaFields} from './schema/fields';
import {type SchemaFieldsInput, type SchemaFieldsOutput} from './schema/infer';
import {type SchemaInit} from './schema/init';
import {
	schemaJoinMessages,
	schemaJoinOr,
	schemaLiteral,
	schemaReceivedLabel,
	schemaTypeLabels
} from './schema/message';
import {type SchemaError, schemaErrorMk, type SchemaResult, schemaResultFail} from './schema/result';
import {type SchemaVerifyFlags} from './schema/verify/flags';
import {type StandardSchemaV1, standardVendor} from './standard/schema';
import {typeCheck} from './type/check';
import {isTypeName, type TypeName} from './type/name';
import {type TypeSpecParsed} from './type/spec/parse';
import {valueTypeLabel} from './value/type/label';
import {SchemaVerifyConfig} from './verify/config';

type SchemaPath = (string | number)[];

/**
 * Outcome of one verification step: the verified value, or the errors found. `typeMismatch`
 * marks a value that doesn't match a type, so the field can describe all of its types instead.
 */
type Checked = {ok: true; data: unknown} | {ok: false; errors: SchemaError[]; typeMismatch?: boolean};

const UNVERIFIABLE = 'Could not be verified';

/**
 * Verifies objects field by field. Field types are checked when the schema is created, and the
 * verified output type is inferred from them, so no separate interface is needed. Get it with
 * `Infer<typeof schema>`.
 *
 * Also a Standard Schema, so it can be used with libraries that accept one.
 *
 * @category Schemas
 *
 * @example
 * ```typescript
 * const userSchema = new Schema({
 * 	name: 'User',
 * 	fields: {
 * 		id: 'string',
 * 		age: 'uint',
 * 		email: ['string', 'null'],
 * 		tags: 'string[]?'
 * 	}
 * });
 *
 * type User = Infer<typeof userSchema>;
 * // {id: string; age: number; email: string | null; tags?: string[] | undefined}
 *
 * const result = userSchema.verify(input);
 * if (result.ok) {
 * 	result.data.id; // string
 * } else {
 * 	result.errorCode; // e.g. 'schemas:User.age|field_does_not_support_value_type:string'
 * 	result.path; // e.g. ['age']
 * }
 * ```
 */
export class Schema<
	const FieldsT extends SchemaFields<TypeName | SchemaCustomName<CustomT>>,
	const CustomT extends SchemaCustom = Record<never, never>,
	OutputT = SchemaFieldsOutput<FieldsT, CustomT>
> implements CustomSchema<SchemaFieldsInput<FieldsT, CustomT>, OutputT> {
	public readonly name: string;
	public readonly fields: ReadonlyMap<string, SchemaField>;
	public readonly strict: boolean;
	/** `true` when verification collects every error instead of stopping at the first. */
	public readonly allErrors: boolean;
	public readonly log: LogLike | null;
	public readonly '~standard': StandardSchemaV1.Props<SchemaFieldsInput<FieldsT, CustomT>, OutputT>;
	private readonly custom: CustomTypes;
	/** Schemas that verify the `object` type of fields with `fields` or `schema`, by field name. */
	private readonly objectSchemas: Map<string, CustomSchema>;
	private readonly transform: ((data: SchemaFieldsOutput<FieldsT, CustomT>) => OutputT) | null;

	/**
	 * @throws Error when `fields` is not an object, a field name is empty, a field has no types
	 * or a type the schema doesn't support, or a custom type is invalid.
	 */
	constructor(init: SchemaInit<FieldsT, CustomT, OutputT>) {
		this.name = typeof init?.name === 'string' ? init.name : '';
		this.strict = init?.strict === true;
		this.allErrors = typeof init?.allErrors === 'boolean' ? init.allErrors : Defaults.Schema.AllErrors;
		this.log = init?.log ?? null;
		this.transform = typeof init?.transform === 'function' ? init.transform : null;
		this.custom = new CustomTypes(this.name, init?.custom);
		this.objectSchemas = new Map<string, CustomSchema>();
		this.fields = this.mkFields(init?.fields, init?.custom);

		this.verify = this.verify.bind(this);
		this.verifyAt = this.verifyAt.bind(this);
		this['~standard'] = {
			version: 1,
			vendor: standardVendor,
			validate: (value: unknown): StandardSchemaV1.Result<OutputT> => {
				const result = this.verify(value);
				if (result.ok) {
					return {value: result.data};
				}

				return {
					issues: result.errors.map((error) => ({
						message: error.message,
						path: error.path.length > 0 ? error.path : undefined
					}))
				};
			}
		};
	}

	private mkFields(fields: unknown, custom: SchemaCustom | undefined): Map<string, SchemaField> {
		if (!isDataObject(fields)) {
			throw new Error(`Schema '${this.name}' fields must be an object keyed by field name.`);
		}

		const result = new Map<string, SchemaField>();

		for (const [name, spec] of Object.entries(fields)) {
			const prefix = `Schema '${this.name}' field '${name}'`;
			if (name === '') {
				throw new Error(`Schema '${this.name}' has a field with an empty name.`);
			}

			const field = new SchemaField(name, spec as FieldsT[string]);
			if (field.types.length === 0) {
				throw new Error(`${prefix} has no types.`);
			}

			field.parsed.forEach((type, i) => {
				if (!type) {
					throw new Error(`${prefix} has an invalid type '${field.types[i]}'.`);
				}

				if (!this.supportsType(type.name)) {
					throw new Error(`${prefix} has unsupported type '${type.name}'.`);
				}
			});

			const objectSchema = this.mkObjectSchema(prefix, field, custom);
			if (objectSchema) {
				this.objectSchemas.set(name, objectSchema);
			}

			result.set(name, field);
		}

		return result;
	}

	/**
	 * Create the schema for a field's `object` type from its `fields`, or check its `schema`.
	 * Inline fields share this schema's custom types, `strict` setting, and logger.
	 */
	private mkObjectSchema(
		prefix: string,
		field: SchemaField,
		custom: SchemaCustom | undefined
	): CustomSchema | null {
		const hasFields = field.nestedFields !== undefined;
		const hasSchema = field.nestedSchema !== undefined;
		if (!hasFields && !hasSchema) {
			return null;
		}

		if (hasFields && hasSchema) {
			throw new Error(`${prefix} has both fields and a schema. Use one.`);
		}

		if (!field.parsed.some((type) => type?.name === 'object')) {
			throw new Error(`${prefix} has ${hasFields ? 'fields' : 'a schema'} but no 'object' type.`);
		}

		if (hasSchema) {
			const schema = field.nestedSchema as CustomSchema | null;
			if (typeof schema?.verifyAt !== 'function') {
				throw new Error(`${prefix} schema is not a schema.`);
			}

			return schema;
		}

		return new Schema<SchemaFields<string>, SchemaCustom, unknown>({
			name: `${this.name}.${field.name}`,
			fields: field.nestedFields as SchemaFields<string>,
			custom: custom,
			strict: this.strict,
			log: this.log
		});
	}

	private supportsType(name: string): boolean {
		return isTypeName(name) || this.custom.has(name);
	}

	/**
	 * Verify `data` against the schema. When it passes, `data` is the verified output, a new
	 * object with the schema's fields. When it fails, `errors` lists what failed, each with an
	 * `errorCode` saying why and a `path` saying where, and `errorCode` and `path` are the first
	 * error's.
	 *
	 * Every field, array item, and nested object is checked, so `errors` has every error, unless
	 * `allErrors` is `false`. Problems with the input as a whole, like a value that isn't an
	 * object or a failed field count, stop verification at once with one error.
	 * @param data		Value to verify.
	 * @param flags		(optional) Flags like `allErrors` and `minFieldCount`.
	 */
	public verify(data: unknown, flags?: SchemaVerifyFlags): SchemaResult<OutputT> {
		const allErrors = typeof flags?.allErrors === 'boolean' ? flags.allErrors : this.allErrors;
		return this.verifyAt(data, {root: this.name, path: [], flags: {...flags, allErrors: allErrors}});
	}

	/**
	 * Verify `data` as a nested object at `at`.
	 * @internal
	 */
	public verifyAt(data: unknown, at: SchemaAt): SchemaResult<OutputT> {
		const checked = this.check(data, at);
		if (!checked.ok) {
			return schemaResultFail(checked.errors);
		}

		if (!this.transform) {
			return resultOk(checked.data as OutputT);
		}

		try {
			return resultOk(this.transform(checked.data as SchemaFieldsOutput<FieldsT, CustomT>));
		} catch (e: unknown) {
			this.logException('transform', e);
			return schemaResultFail([this.error(at, 'exception', at.path, UNVERIFIABLE, 'transform')]);
		}
	}

	/**
	 * Verify the object's keys and fields. Checks on the object as a whole return at once.
	 * Field errors are collected, unless `allErrors` is `false`.
	 */
	private check(data: unknown, at: SchemaAt): Checked {
		const path = at.path;
		const all = this.collectsAll(at);

		try {
			const cfg = new SchemaVerifyConfig(at.flags);

			if (data === undefined || data === null) {
				return this.failed(
					at,
					'missing_schema_data',
					path,
					`Expected an object, received ${schemaReceivedLabel(data)}`
				);
			}

			if (!isDataObject(data)) {
				return this.failed(
					at,
					'data_not_schema_data_object',
					path,
					`Expected an object, received ${schemaReceivedLabel(data)}`
				);
			}

			const dataKeys = Object.keys(data);
			if (cfg.failOnEmptyInputObject && dataKeys.length === 0) {
				return this.failed(at, 'empty_input_object', path, 'Expected at least one field');
			}

			if (this.fields.size === 0 && cfg.failOnEmptySchema) {
				return this.failed(at, 'empty_schema_object', path, 'Schema has no fields');
			}

			// Input keys without a matching schema field don't count toward the minimum.
			let matchedFieldCount = 0;
			for (const name of this.fields.keys()) {
				if (Object.prototype.hasOwnProperty.call(data, name)) {
					matchedFieldCount++;
				}
			}

			if (cfg.minFieldCount > 0 && matchedFieldCount < cfg.minFieldCount) {
				return this.failed(
					at,
					`field_count_${matchedFieldCount}_below_min_${cfg.minFieldCount}`,
					path,
					`Expected at least ${cfg.minFieldCount} ${cfg.minFieldCount === 1 ? 'field' : 'fields'}, received ${matchedFieldCount}`
				);
			}

			if (cfg.maxFieldCount > 0 && dataKeys.length > cfg.maxFieldCount) {
				return this.failed(
					at,
					`field_count_${dataKeys.length}_exceeds_max_${cfg.maxFieldCount}`,
					path,
					`Expected at most ${cfg.maxFieldCount} ${cfg.maxFieldCount === 1 ? 'key' : 'keys'}, received ${dataKeys.length}`
				);
			}

			const errors: SchemaError[] = [];

			if (this.strict) {
				for (const key of dataKeys) {
					if (this.fields.has(key)) {
						continue;
					}

					errors.push(this.error(at, 'unknown_field', [...path, key], 'Unknown field'));
					if (!all) {
						return {ok: false, errors: errors};
					}
				}
			}

			const output: Record<string, unknown> = {};

			for (const [name, field] of this.fields) {
				// Members every object inherits (toString, constructor, ...) are not field
				// values unless the data object defines them itself.
				const inherited =
					name in Object.prototype && !Object.prototype.hasOwnProperty.call(data, name);
				const value = inherited ? undefined : data[name];

				const fieldPath = [...path, name];
				const verified = this.verifyField(field, value, fieldPath, at);
				if (!verified.ok) {
					errors.push(...this.withFieldMessage(field, fieldPath, verified.errors));
					if (!all) {
						return {ok: false, errors: errors};
					}

					continue;
				}

				// Fields absent from input (allowed by an optional field type) are left out of
				// output, unless the field has a default value to use in their place.
				if (value !== undefined || field.defaultValue !== undefined) {
					objectSet(output, name, verified.data);
				}
			}

			return errors.length > 0 ? {ok: false, errors: errors} : {ok: true, data: output};
		} catch (e: unknown) {
			this.logException('verify', e);
			return this.failed(at, 'exception', path, UNVERIFIABLE);
		}
	}

	/**
	 * Verify one field's value against the field's types and rules.
	 *
	 * @remarks
	 * Array values are checked one item at a time against the field's array types
	 * (e.g. `string[]`). All other values, and arrays the array types don't match,
	 * are checked as a whole against the field's non-array types. An absent value
	 * passes when a field type is `undefined` or ends with `?`, and is replaced by
	 * the field's `defaultValue` when one is set.
	 */
	private verifyField(field: SchemaField, value: unknown, path: SchemaPath, at: SchemaAt): Checked {
		let input = value;

		if (input === undefined) {
			if (!field.optional) {
				return this.failed(at, 'missing_field_value', path, 'Required');
			}

			if (field.defaultValue === undefined) {
				return {ok: true, data: undefined};
			}

			// Default values are verified the same way as input values.
			input = field.defaultValue;
		}

		const hasItemType = field.parsed.some((type) => type?.array === true);
		const hasWholeType = field.parsed.some((type) => type?.array === false);
		let perItem = Array.isArray(input) && hasItemType;
		let verified: Checked;

		if (Array.isArray(input) && hasItemType) {
			verified = this.verifyFieldValues(field, input, path, at);

			// Non-array types like 'iterable' can still accept the array as a whole.
			if (!verified.ok && hasWholeType) {
				const whole = this.verifyFieldValue(field, input, path, false, at);

				if (whole.ok) {
					verified = whole;
					perItem = false;
				}
			}
		} else {
			verified = this.verifyFieldValue(field, input, path, false, at);
		}

		if (!verified.ok || field.ruleset.size() === 0) {
			return verified;
		}

		// Rules describe the field's element type, so arrays verified per item have their rules
		// checked per item too.
		const all = this.collectsAll(at);
		const errors: SchemaError[] = [];
		const items: unknown[] = perItem && Array.isArray(input) ? input : [input];
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			const itemPath = perItem ? [...path, i] : path;

			// Types already accepted these as intentionally empty. Rules describe content.
			if (item === null || item === undefined) {
				continue;
			}

			// Error codes are logged and stored, so they leave out the value.
			const result = field.ruleset.verify(item, {
				valueLabel: this.pathLabel(at, itemPath),
				omitValues: true
			});
			if (result.ok) {
				continue;
			}

			// `rules_` codes mean a rule failed. Other codes are exceptions.
			const failed = result.errorCode.startsWith('rules_');
			const code = failed
				? `ruleset_fail:[${result.report.failedMatchers.join(',')}]`
				: result.errorCode;
			const message = failed ? schemaJoinMessages(result.report.messages, ', and ') : '';
			errors.push(this.error(at, code, itemPath, message !== '' ? message : UNVERIFIABLE));

			if (!all) {
				break;
			}
		}

		return errors.length > 0 ? {ok: false, errors: errors} : verified;
	}

	/**
	 * Verify each item in `values` against the field's array types (e.g. `string[]`).
	 * Each item must match at least one of them.
	 */
	private verifyFieldValues(
		field: SchemaField,
		values: unknown[],
		path: SchemaPath,
		at: SchemaAt
	): Checked {
		const all = this.collectsAll(at);
		const items: unknown[] = [];
		const errors: SchemaError[] = [];

		for (let i = 0; i < values.length; i++) {
			const result = this.verifyFieldValue(field, values[i], [...path, i], true, at);
			if (!result.ok) {
				errors.push(...result.errors);
				if (!all) {
					break;
				}

				continue;
			}

			items.push(result.data);
		}

		return errors.length > 0 ? {ok: false, errors: errors} : {ok: true, data: items};
	}

	/**
	 * Verify a single value against the field's types. The first matching type wins.
	 * @param arrayItem		`true` when `value` is one item from an array field value. Items match
	 *						array types (e.g. `string[]`), everything else matches non-array types.
	 */
	private verifyFieldValue(
		field: SchemaField,
		value: unknown,
		path: SchemaPath,
		arrayItem: boolean,
		at: SchemaAt
	): Checked {
		const types = field.parsed.filter((type): type is TypeSpecParsed => type?.array === arrayItem);

		if (value === null) {
			if (types.some((type) => type.name === 'null')) {
				// Accepted null values pass through to verified output as null.
				return {ok: true, data: null};
			}

			return this.failed(at, 'field_does_not_support_type:null', path, this.typeMessage(types, null));
		}

		let firstFail: Checked | null = null;
		let schemaFail: Checked | null = null;

		for (const type of types) {
			const result = this.verifyValue(type.name, value, path, at, this.objectSchemas.get(field.name));

			// Greedy: use the result from the first type that passes.
			if (result.ok) {
				return result;
			}

			firstFail ??= result;

			// An object that fails a child schema failed inside that schema. That error says more
			// than a type mismatch from another type in the union.
			const isSchemaType =
				this.custom.schemas.has(type.name) ||
				(type.name === 'object' && this.objectSchemas.has(field.name));
			if (!schemaFail && isDataObject(value) && isSchemaType) {
				schemaFail = result;
			}
		}

		if (schemaFail) {
			return schemaFail;
		}

		if (firstFail && !firstFail.ok) {
			// Describe every type the field accepts, not only the first one that failed.
			if (!firstFail.typeMismatch) {
				return firstFail;
			}

			const first = firstFail.errors[0];
			return {
				ok: false,
				errors: [schemaErrorMk(first.errorCode, first.path, this.typeMessage(types, value))]
			};
		}

		// No field type applies to this kind of value, e.g. a string for a field with only array
		// types.
		return this.failed(
			at,
			`field_does_not_support_type:${valueTypeLabel(value)}`,
			path,
			this.typeMessage(types, value)
		);
	}

	/**
	 * Verify `value` against one built-in or custom type.
	 * @param objectSchema		(optional) Schema for the `object` type, from the field's `fields` or
	 *							`schema`.
	 */
	private verifyValue(
		name: string,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt,
		objectSchema?: CustomSchema
	): Checked {
		if (name === 'object' && objectSchema) {
			return this.verifyNested(objectSchema, value, path, at);
		}

		if (isTypeName(name)) {
			return typeCheck(name, value)
				? {ok: true, data: value}
				: this.mismatch(at, `field_does_not_support_value_type:${valueTypeLabel(value)}`, path);
		}

		const schema = this.custom.schemas.get(name);
		if (schema) {
			return this.verifyNested(schema, value, path, at);
		}

		const values = this.custom.enums.get(name);
		if (values) {
			return values.has(value as SchemaEnumValue)
				? {ok: true, data: value}
				: this.mismatch(at, `value_not_in_enum:${name}`, path);
		}

		const verifier = this.custom.verifiers.get(name);
		if (verifier) {
			return this.verifyCustomValue(name, verifier, value, path, at);
		}

		return this.failed(at, `field_does_not_support_type:${name}`, path, UNVERIFIABLE);
	}

	/**
	 * Verify a nested object with a child schema.
	 */
	private verifyNested(schema: CustomSchema, value: unknown, path: SchemaPath, at: SchemaAt): Checked {
		if (!isDataObject(value)) {
			return this.mismatch(at, 'value_does_not_contain_schema_data', path, valueTypeLabel(value));
		}

		const result = schema.verifyAt(value, {
			root: at.root,
			path: path,
			// Field counts describe one object and stay with the schema they were given to.
			// Whether to collect every error is the root schema's choice.
			flags: {
				failOnEmptyInputObject: at.flags?.failOnEmptyInputObject,
				failOnEmptySchema: at.flags?.failOnEmptySchema,
				allErrors: this.collectsAll(at)
			}
		});

		return result.ok ? {ok: true, data: result.data} : {ok: false, errors: [...result.errors]};
	}

	private verifyCustomValue(
		name: string,
		verifier: (value: unknown) => unknown,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt
	): Checked {
		try {
			const result = verifier(value);

			if (typeof (result as {then?: unknown})?.then === 'function') {
				return this.failed(at, `custom_type_verifier_async:${name}`, path, UNVERIFIABLE);
			}

			// Verifiers are caller code. Their result can't be trusted to be a `Result`.
			if (!isResult(result)) {
				return this.failed(at, `custom_type_verifier_bad_result:${name}`, path, UNVERIFIABLE);
			}

			if (!result.ok) {
				return result.errorCode
					? {ok: false, errors: [schemaErrorMk(result.errorCode, path, `Invalid ${name}`)]}
					: this.failed(at, `custom_type_verifier_failed:${name}`, path, `Invalid ${name}`);
			}

			return {ok: true, data: result.data};
		} catch (e: unknown) {
			this.logException(`custom type verifier '${name}'`, e);
			return this.failed(at, 'exception', path, UNVERIFIABLE, `verifier:${name}`);
		}
	}

	/**
	 * Use the field's `message` for its own errors and its array items' errors. Errors from
	 * nested schemas keep their messages.
	 */
	private withFieldMessage(
		field: SchemaField,
		fieldPath: SchemaPath,
		errors: SchemaError[]
	): SchemaError[] {
		const message = field.message;
		if (message === null) {
			return errors;
		}

		return errors.map((error) => {
			const own =
				error.path.length === fieldPath.length ||
				(error.path.length === fieldPath.length + 1 &&
					typeof error.path[fieldPath.length] === 'number');

			return own ? schemaErrorMk(error.errorCode, error.path, message) : error;
		});
	}

	/**
	 * `true` unless this verification stops at the first error. The root schema sets it.
	 */
	private collectsAll(at: SchemaAt): boolean {
		return at.flags?.allErrors !== false;
	}

	/**
	 * Path label used in error codes, e.g. `User.tags.[2]`.
	 */
	private pathLabel(at: SchemaAt, path: SchemaPath): string {
		return [at.root, ...path.map((part) => (typeof part === 'number' ? `[${part}]` : part))].join('.');
	}

	private error(
		at: SchemaAt,
		code: string,
		path: SchemaPath,
		message: string,
		...extra: string[]
	): SchemaError {
		return schemaErrorMk(schemaError(code, this.pathLabel(at, path), ...extra), path, message);
	}

	private failed(
		at: SchemaAt,
		code: string,
		path: SchemaPath,
		message: string,
		...extra: string[]
	): Checked {
		return {ok: false, errors: [this.error(at, code, path, message, ...extra)]};
	}

	/**
	 * A value that doesn't match one type. Its message is replaced by one describing all of the
	 * field's types.
	 */
	private mismatch(at: SchemaAt, code: string, path: SchemaPath, ...extra: string[]): Checked {
		return {ok: false, errors: [this.error(at, code, path, '', ...extra)], typeMismatch: true};
	}

	/**
	 * Message for a value that matches none of `types`, like
	 * `Expected a string or null, received an integer`. Leaves out what was received when an enum
	 * lists values of the same kind, like `Expected one of 'admin', 'member'`.
	 */
	private typeMessage(types: readonly TypeSpecParsed[], value: unknown): string {
		const expected: string[] = [];
		let sameKindAsEnum = false;

		for (const type of types) {
			let label: string;
			const values = this.custom.enums.get(type.name);

			if (isTypeName(type.name)) {
				label = schemaTypeLabels[type.name];
			} else if (values) {
				label = `one of ${[...values].map((item) => schemaLiteral(item)).join(', ')}`;
				sameKindAsEnum ||= [...values].some((item) => typeof item === typeof value);
			} else if (this.custom.schemas.has(type.name)) {
				label = 'an object';
			} else {
				label = `a valid ${type.name}`;
			}

			if (!expected.includes(label)) {
				expected.push(label);
			}
		}

		// Fields with only array types expect an array in place of other values.
		const expectedText = schemaJoinOr(expected.length > 0 ? expected : ['an array']);
		return sameKindAsEnum
			? `Expected ${expectedText}`
			: `Expected ${expectedText}, received ${schemaReceivedLabel(value)}`;
	}

	private logException(where: string, e: unknown): void {
		const msg = e instanceof Error ? e.message : String(e);
		this.log?.error(`Schema '${this.name}' exception in ${where}: ${msg}`);
	}
}
