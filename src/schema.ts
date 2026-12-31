import {type LogLike} from '@toreda/shared-types';
import {CustomTypes} from './custom/types';
import {isDataObject} from './is/data/object';
import {objectSet} from './object/set';
import {isResult, type Result, resultFail, resultOk} from './result';
import {type CustomSchema, type SchemaAt, type SchemaCustom, type SchemaCustomName} from './schema/custom';
import {schemaError} from './schema/error';
import {SchemaField} from './schema/field';
import {type SchemaFields} from './schema/fields';
import {type SchemaFieldsInput, type SchemaFieldsOutput} from './schema/infer';
import {type SchemaInit} from './schema/init';
import {type SchemaVerifyFlags} from './schema/verify/flags';
import {type StandardSchemaV1, standardVendor} from './standard/schema';
import {typeCheck} from './type/check';
import {isTypeName, type TypeName} from './type/name';
import {type TypeSpecParsed} from './type/spec/parse';
import {valueTypeLabel} from './value/type/label';
import {SchemaVerifyConfig} from './verify/config';

type SchemaPath = (string | number)[];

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
	public readonly log: LogLike | null;
	public readonly '~standard': StandardSchemaV1.Props<SchemaFieldsInput<FieldsT, CustomT>, OutputT>;
	private readonly custom: CustomTypes;
	private readonly transform: ((data: SchemaFieldsOutput<FieldsT, CustomT>) => OutputT) | null;

	/**
	 * @throws Error when `fields` is not an object, a field name is empty, a field has no types
	 * or a type the schema doesn't support, or a custom type is invalid.
	 */
	constructor(init: SchemaInit<FieldsT, CustomT, OutputT>) {
		this.name = typeof init?.name === 'string' ? init.name : '';
		this.strict = init?.strict === true;
		this.log = init?.log ?? null;
		this.transform = typeof init?.transform === 'function' ? init.transform : null;
		this.custom = new CustomTypes(this.name, init?.custom);
		this.fields = this.mkFields(init?.fields);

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

				const path = result.path && result.path.length > 0 ? result.path : undefined;
				return {issues: [{message: result.errorCode, path: path}]};
			}
		};
	}

	private mkFields(fields: unknown): Map<string, SchemaField> {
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

			result.set(name, field);
		}

		return result;
	}

	private supportsType(name: string): boolean {
		return isTypeName(name) || this.custom.has(name);
	}

	/**
	 * Verify `data` against the schema. When it passes, `data` is the verified output, a new
	 * object with the schema's fields. When it fails, `errorCode` says why and `path` says
	 * where.
	 * @param data		Value to verify.
	 * @param flags		(optional) Flags like `minFieldCount`.
	 */
	public verify(data: unknown, flags?: SchemaVerifyFlags): Result<OutputT> {
		return this.verifyAt(data, {root: this.name, path: [], flags: flags});
	}

	/**
	 * Verify `data` as a nested object at `at`.
	 * @internal
	 */
	public verifyAt(data: unknown, at: SchemaAt): Result<OutputT> {
		const path = at.path;

		try {
			const cfg = new SchemaVerifyConfig(at.flags);

			if (data === undefined || data === null) {
				return this.fail(at, 'missing_schema_data', path);
			}

			if (!isDataObject(data)) {
				return this.fail(at, 'data_not_schema_data_object', path);
			}

			const dataKeys = Object.keys(data);
			if (cfg.failOnEmptyInputObject && dataKeys.length === 0) {
				return this.fail(at, 'empty_input_object', path);
			}

			if (this.fields.size === 0 && cfg.failOnEmptySchema) {
				return this.fail(at, 'empty_schema_object', path);
			}

			// Input keys without a matching schema field don't count toward the minimum.
			let matchedFieldCount = 0;
			for (const name of this.fields.keys()) {
				if (Object.prototype.hasOwnProperty.call(data, name)) {
					matchedFieldCount++;
				}
			}

			if (cfg.minFieldCount > 0 && matchedFieldCount < cfg.minFieldCount) {
				return this.fail(at, `field_count_${matchedFieldCount}_below_min_${cfg.minFieldCount}`, path);
			}

			if (cfg.maxFieldCount > 0 && dataKeys.length > cfg.maxFieldCount) {
				return this.fail(at, `field_count_${dataKeys.length}_exceeds_max_${cfg.maxFieldCount}`, path);
			}

			if (this.strict) {
				for (const key of dataKeys) {
					if (!this.fields.has(key)) {
						return this.fail(at, 'unknown_field', [...path, key]);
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

				const verified = this.verifyField(field, value, [...path, name], at);
				if (!verified.ok) {
					return verified;
				}

				// Fields absent from input (allowed by an optional field type) are left out of
				// output, unless the field has a default value to use in their place.
				if (value !== undefined || field.defaultValue !== undefined) {
					objectSet(output, name, verified.data);
				}
			}

			if (!this.transform) {
				return resultOk(output as OutputT);
			}

			try {
				return resultOk(this.transform(output as SchemaFieldsOutput<FieldsT, CustomT>));
			} catch (e: unknown) {
				this.logException('transform', e);
				return this.fail(at, 'exception', path, 'transform');
			}
		} catch (e: unknown) {
			this.logException('verify', e);
			return this.fail(at, 'exception', path);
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
	private verifyField(field: SchemaField, value: unknown, path: SchemaPath, at: SchemaAt): Result<unknown> {
		let input = value;

		if (input === undefined) {
			if (!field.optional) {
				return this.fail(at, 'missing_field_value', path);
			}

			if (field.defaultValue === undefined) {
				return resultOk(undefined);
			}

			// Default values are verified the same way as input values.
			input = field.defaultValue;
		}

		const hasItemType = field.parsed.some((type) => type?.array === true);
		const hasWholeType = field.parsed.some((type) => type?.array === false);
		let perItem = Array.isArray(input) && hasItemType;
		let verified: Result<unknown>;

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
		const items: unknown[] = perItem && Array.isArray(input) ? input : [input];
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			const itemPath = perItem ? [...path, i] : path;

			// Types already accepted these as intentionally empty. Rules describe content.
			if (item === null || item === undefined) {
				continue;
			}

			const result = field.ruleset.verify(item, {valueLabel: this.pathLabel(at, itemPath)});
			if (result.ok) {
				continue;
			}

			// `rules_` codes mean a rule failed. Other codes are exceptions.
			if (!result.errorCode.startsWith('rules_')) {
				return this.fail(at, result.errorCode, itemPath);
			}

			const matchers = result.report.failedMatchers.join(',');
			return this.fail(at, `ruleset_fail:[${matchers}]`, itemPath);
		}

		return verified;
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
	): Result<unknown> {
		const items: unknown[] = [];

		for (let i = 0; i < values.length; i++) {
			const result = this.verifyFieldValue(field, values[i], [...path, i], true, at);
			if (!result.ok) {
				return result;
			}

			items.push(result.data);
		}

		return resultOk(items);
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
	): Result<unknown> {
		const types = field.parsed.filter((type): type is TypeSpecParsed => type?.array === arrayItem);

		if (value === null) {
			if (types.some((type) => type.name === 'null')) {
				// Accepted null values pass through to verified output as null.
				return resultOk(null);
			}

			return this.fail(at, 'field_does_not_support_type:null', path);
		}

		let firstFail: Result<unknown> | null = null;
		let schemaFail: Result<unknown> | null = null;

		for (const type of types) {
			const result = this.verifyValue(type.name, value, path, at);

			// Greedy: use the result from the first type that passes.
			if (result.ok) {
				return result;
			}

			firstFail ??= result;

			// An object that fails a child schema failed inside that schema. That error says more
			// than a type mismatch from another type in the union.
			if (!schemaFail && isDataObject(value) && this.custom.schemas.has(type.name)) {
				schemaFail = result;
			}
		}

		const fail = schemaFail ?? firstFail;
		if (fail) {
			return fail;
		}

		// No field type applies to this kind of value, e.g. an array value for a field with no
		// array types.
		return this.fail(at, `field_does_not_support_type:${valueTypeLabel(value)}`, path);
	}

	/**
	 * Verify `value` against one built-in or custom type.
	 */
	private verifyValue(name: string, value: unknown, path: SchemaPath, at: SchemaAt): Result<unknown> {
		if (isTypeName(name)) {
			return typeCheck(name, value)
				? resultOk(value)
				: this.fail(at, `field_does_not_support_value_type:${valueTypeLabel(value)}`, path);
		}

		const schema = this.custom.schemas.get(name);
		if (schema) {
			if (!isDataObject(value)) {
				return this.fail(at, 'value_does_not_contain_schema_data', path, valueTypeLabel(value));
			}

			return schema.verifyAt(value, {
				root: at.root,
				path: path,
				// Field counts describe one object and stay with the schema they were given to.
				flags: {
					failOnEmptyInputObject: at.flags?.failOnEmptyInputObject,
					failOnEmptySchema: at.flags?.failOnEmptySchema
				}
			});
		}

		const verifier = this.custom.verifiers.get(name);
		if (verifier) {
			return this.verifyCustomValue(name, verifier, value, path, at);
		}

		return this.fail(at, `field_does_not_support_type:${name}`, path);
	}

	private verifyCustomValue(
		name: string,
		verifier: (value: unknown) => unknown,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt
	): Result<unknown> {
		try {
			const result = verifier(value);

			if (typeof (result as {then?: unknown})?.then === 'function') {
				return this.fail(at, `custom_type_verifier_async:${name}`, path);
			}

			// Verifiers are caller code. Their result can't be trusted to be a `Result`.
			if (!isResult(result)) {
				return this.fail(at, `custom_type_verifier_bad_result:${name}`, path);
			}

			if (!result.ok) {
				return result.errorCode
					? resultFail(result.errorCode, path)
					: this.fail(at, `custom_type_verifier_failed:${name}`, path);
			}

			return resultOk(result.data);
		} catch (e: unknown) {
			this.logException(`custom type verifier '${name}'`, e);
			return this.fail(at, 'exception', path, `verifier:${name}`);
		}
	}

	/**
	 * Path label used in error codes, e.g. `User.tags.[2]`.
	 */
	private pathLabel(at: SchemaAt, path: SchemaPath): string {
		return [at.root, ...path.map((part) => (typeof part === 'number' ? `[${part}]` : part))].join('.');
	}

	private fail(at: SchemaAt, code: string, path: SchemaPath, ...extra: string[]): Result<never> {
		return resultFail(schemaError(code, this.pathLabel(at, path), ...extra), path);
	}

	private logException(where: string, e: unknown): void {
		const msg = e instanceof Error ? e.message : String(e);
		this.log?.error(`Schema '${this.name}' exception in ${where}: ${msg}`);
	}
}
