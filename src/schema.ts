import {type LogLike} from '@toreda/shared-types';
import {arrayAppend} from './array/append';
import {type CustomTypeDef, CustomTypes} from './custom/types';
import {isDataObject} from './is/data/object';
import {isUInt} from './is/uint';
import {objectSet} from './object/set';
import Defaults from './defaults';
import {isResult, type Result, resultFail, resultOk} from './result';
import {type Ruleset} from './ruleset';
import {rulesetJson} from './ruleset/json';
import {type JsonRule, type JsonValueType, jsonAll, jsonAny, jsonRuleSchema} from './matcher/json';
import {
	type CustomSchema,
	type SchemaAt,
	type SchemaCustom,
	type SchemaCustomName,
	type SchemaEnumValue
} from './schema/custom';
import {type SchemaCheck, schemaChecksMk} from './schema/checks';
import {schemaError} from './schema/error';
import {SchemaField} from './schema/field';
import {type SchemaFields, type SchemaFieldSpec} from './schema/fields';
import {type SchemaFieldsInput, type SchemaFieldsOutput} from './schema/infer';
import {type SchemaInit} from './schema/init';
import {
	isJsonValue,
	type JsonSchema,
	jsonSchemaDefName,
	type JsonSchemaTarget,
	jsonSchemaTargets,
	jsonSchemaTypes,
	JsonSchemaUnsupported,
	type SchemaJsonFlags
} from './schema/json';
import {
	schemaFieldOptionHint,
	schemaFieldOptions,
	schemaVariantOptions,
	unknownOption
} from './schema/options';
import {
	schemaJoinMessages,
	schemaJoinOr,
	schemaLiteral,
	schemaReceivedLabel,
	schemaTypeLabels
} from './schema/message';
import {
	schemaCreateFail,
	type SchemaCreateResult,
	type SchemaError,
	schemaErrorMk,
	type SchemaResult,
	schemaResultFail
} from './schema/result';
import {type SchemaVerifyFlags} from './schema/verify/flags';
import {type StandardJSONSchemaV1, type StandardSchemaV1, standardVendor} from './standard/schema';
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
type Checked =
	| {ok: true; data: unknown}
	| {
			ok: false;
			errors: SchemaError[];
			typeMismatch?: boolean;
			/** `true` when `maxErrors` was reached and errors were left out. */
			truncated?: boolean;
	  };

/** Errors collected while verifying the parts of a value, like an object's fields. */
interface Collected {
	errors: SchemaError[];
	/** `true` when `maxErrors` was reached and errors were left out. */
	truncated: boolean;
}

const UNVERIFIABLE = 'Could not be verified';

/** An object type's variants: the key whose value picks one, and each variant's schema. */
/** A schema in a JSON Schema document's definitions. */
interface JsonDef {
	name: string;
	schema: JsonSchema;
}

/** Settings and state for one `toJsonSchema` call. */
interface JsonContext {
	readonly io: 'input' | 'output';
	readonly target: JsonSchemaTarget;
	readonly unsupported: 'fail' | 'any';
	readonly rules: 'describe' | 'strict';
	/** Schema being converted. Other schemas refer to it with `#`. */
	readonly root: object;
	/** Definitions for the other schemas used, keyed by schema. */
	readonly defs: Map<object, JsonDef>;
	readonly names: Set<string>;
}

interface ObjectVariants {
	readonly discriminator: string;
	readonly schemas: ReadonlyMap<string, CustomSchema>;
}

const JSON_VALUE_TYPES: ReadonlySet<string> = new Set<JsonValueType>([
	'string',
	'number',
	'integer',
	'boolean',
	'null',
	'array',
	'object'
]);

/**
 * JSON type of the values `schema` accepts, from the schemas `toJsonSchema` writes for a type:
 * its `type` keyword, or `object` for a `$ref` to a schema and for variants. `null` when it
 * isn't one type, like `{}`.
 */
function jsonValueType(schema: JsonRule): JsonValueType | null {
	if (typeof schema === 'boolean') {
		return null;
	}

	if (typeof schema.type === 'string' && JSON_VALUE_TYPES.has(schema.type)) {
		return schema.type as JsonValueType;
	}

	return '$ref' in schema || 'oneOf' in schema ? 'object' : null;
}

/**
 * Built-in types each built-in type is part of: every `uint` is an `int` and a `number`, and
 * every `url` is a `string` and an `iterable`.
 */
/** Verifies a value with a schema's fields, without its transform, for type name `self`. */
type FieldsVerifier = (data: unknown, at: SchemaAt) => SchemaResult<unknown>;

const builtinWider: Readonly<Record<TypeName, readonly TypeName[]>> = {
	array: ['iterable'],
	bigint: [],
	boolean: [],
	date: ['object'],
	email: ['string', 'iterable'],
	function: [],
	int: ['number'],
	isodate: ['string', 'iterable'],
	isodatetime: ['string', 'iterable'],
	iterable: [],
	null: [],
	number: [],
	object: [],
	string: ['iterable'],
	symbol: [],
	time: ['function'],
	uint: ['int', 'number'],
	undefined: [],
	url: ['string', 'iterable'],
	uuid: ['string', 'iterable']
};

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
 * 		email: 'string | null',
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
	const FieldsT extends SchemaFields<TypeName | 'self' | SchemaCustomName<CustomT>>,
	const CustomT extends SchemaCustom = Record<never, never>,
	OutputT = SchemaFieldsOutput<FieldsT, CustomT>
> implements CustomSchema<SchemaFieldsInput<FieldsT, CustomT>, OutputT> {
	public readonly name: string;
	public readonly fields: ReadonlyMap<string, SchemaField>;
	public readonly strict: boolean;
	/** `true` when verification collects every error instead of stopping at the first. */
	public readonly allErrors: boolean;
	/** Most errors one `verify` call collects. `0` is no limit. */
	public readonly maxErrors: number;
	public readonly log: LogLike | null;
	public readonly '~standard': StandardSchemaV1.Props<SchemaFieldsInput<FieldsT, CustomT>, OutputT> &
		StandardJSONSchemaV1.Props<SchemaFieldsInput<FieldsT, CustomT>, OutputT>;
	private readonly custom: CustomTypes;
	/** Checks of the verified fields together. They run after every field passes. */
	private readonly checks: readonly SchemaCheck[];
	/** Schemas that verify the `object` type of fields with `fields` or `schema`. */
	private readonly objectSchemas: Map<SchemaField, CustomSchema>;
	/** Field each value must match, for fields whose `object` type is a record. */
	private readonly recordValues: Map<SchemaField, SchemaField>;
	/** Field for each item, for fields whose `array` type is a tuple. */
	private readonly tupleItems: Map<SchemaField, SchemaField[]>;
	/** Discriminator and variant schemas, for fields whose `object` type has variants. */
	private readonly objectVariants: Map<SchemaField, ObjectVariants>;
	private readonly transform: ((data: SchemaFieldsOutput<FieldsT, CustomT>) => OutputT) | null;
	/**
	 * For an inline object or variant, gets the verifier of the schema it was created for. Type
	 * name `self` in it refers to the outermost schema being defined, not the inline one.
	 */
	private ownerSelf: (() => FieldsVerifier) | null = null;

	/**
	 * @throws Error when `fields` is not an object, a field name is empty, a field has no types,
	 * a type the schema doesn't support, an unknown option, or a default value without an optional
	 * type, or a custom type is invalid.
	 */
	constructor(init: SchemaInit<FieldsT, CustomT, OutputT>) {
		this.name = typeof init?.name === 'string' ? init.name : '';
		this.strict = typeof init?.strict === 'boolean' ? init.strict : Defaults.Schema.Strict;
		this.allErrors = typeof init?.allErrors === 'boolean' ? init.allErrors : Defaults.Schema.AllErrors;
		this.maxErrors = isUInt(init?.maxErrors) ? init.maxErrors : Defaults.Schema.MaxErrors;
		this.log = init?.log ?? null;
		this.transform = typeof init?.transform === 'function' ? init.transform : null;
		this.custom = new CustomTypes(this.name, init?.custom);
		this.checks = schemaChecksMk(this.name, init?.checks);
		this.objectSchemas = new Map<SchemaField, CustomSchema>();
		this.recordValues = new Map<SchemaField, SchemaField>();
		this.tupleItems = new Map<SchemaField, SchemaField[]>();
		this.objectVariants = new Map<SchemaField, ObjectVariants>();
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
			},
			jsonSchema: {
				input: (options): JsonSchema => this.standardJsonSchema('input', options),
				output: (options): JsonSchema => this.standardJsonSchema('output', options)
			}
		};
	}

	/**
	 * Describe the schema as JSON Schema, for tools that take one: API docs, form builders, and
	 * model tool definitions.
	 *
	 * The result describes the fields' types: objects, arrays, tuples, records, variants, enums,
	 * optional fields, default values, unknown keys, and `self`. It describes `rules`,
	 * `arrayRules`, and the rules of custom types where JSON Schema can, and accepts any value in
	 * place of a matcher it can't describe, like `satisfy`, unless flag `rules` is `'strict'`. It
	 * doesn't describe `checks`. The JSON Schema doesn't reject values `verify` accepts, apart from
	 * how JSON Schema counts string lengths and validators check formats, but can accept values
	 * `verify` rejects. Always verify input with the schema itself.
	 *
	 * Parts JSON Schema can't describe fail with `schemas:<path>|json_schema_unsupported:<what>`:
	 * types without a JSON value (`bigint`, `date`, `function`, `iterable`, `symbol`, `time`),
	 * custom verifiers, and in output, a `transform`. Flag `unsupported: 'any'` accepts any value
	 * for them instead.
	 * @param flags		(optional) `io`, `target`, `unsupported`, and `rules`.
	 *
	 * @example
	 * ```typescript
	 * const result = userSchema.toJsonSchema();
	 * if (result.ok) {
	 * 	result.data; // {$schema: '...', title: 'User', type: 'object', properties: {...}, ...}
	 * }
	 * ```
	 */
	public toJsonSchema(flags?: SchemaJsonFlags): Result<JsonSchema> {
		const target = flags?.target ?? 'draft-2020-12';
		if (!Object.hasOwn(jsonSchemaTargets, target)) {
			return resultFail(schemaError(`json_schema_unsupported:target:${String(target)}`, this.name));
		}

		const unsupported = flags?.unsupported ?? 'fail';
		if (unsupported !== 'fail' && unsupported !== 'any') {
			return resultFail(schemaError(`json_schema_bad_flag:unsupported`, this.name));
		}

		const rules = flags?.rules ?? 'describe';
		if (rules !== 'describe' && rules !== 'strict') {
			return resultFail(schemaError(`json_schema_bad_flag:rules`, this.name));
		}

		const ctx: JsonContext = {
			io: flags?.io === 'output' ? 'output' : 'input',
			target: target,
			unsupported: unsupported,
			rules: rules,
			root: this,
			defs: new Map<object, JsonDef>(),
			names: new Set<string>()
		};

		try {
			const body = this.jsonSelf(ctx, () => '#', this.name);
			const defs: JsonSchema = {};
			for (const def of ctx.defs.values()) {
				defs[def.name] = def.schema;
			}

			const result: JsonSchema = {$schema: jsonSchemaTargets[target]};
			if (this.name !== '') {
				result.title = this.name;
			}

			Object.assign(result, body);
			if (ctx.defs.size > 0) {
				result[target === 'draft-07' ? 'definitions' : '$defs'] = defs;
			}

			return resultOk(result);
		} catch (e: unknown) {
			if (e instanceof JsonSchemaUnsupported) {
				return resultFail(schemaError(`json_schema_unsupported:${e.what}`, e.label));
			}

			this.logException('toJsonSchema', e);
			return resultFail(schemaError('exception', this.name, 'toJsonSchema'));
		}
	}

	/**
	 * Standard JSON Schema converter. The spec has converters throw for what they can't convert.
	 */
	private standardJsonSchema(io: 'input' | 'output', options: StandardJSONSchemaV1.Options): JsonSchema {
		const unsupported = options?.libraryOptions?.unsupported;
		const rules = options?.libraryOptions?.rules;
		const result = this.toJsonSchema({
			io: io,
			target: options?.target as JsonSchemaTarget,
			unsupported: unsupported === undefined ? undefined : (unsupported as 'fail' | 'any'),
			rules: rules === undefined ? undefined : (rules as 'describe' | 'strict')
		});

		if (!result.ok) {
			throw new Error(`Schema '${this.name}' can't be converted to JSON Schema: ${result.errorCode}`);
		}

		return result.data;
	}

	/**
	 * JSON Schema for this schema where it's used, or `{}` when its output can't be described.
	 * @param self		Gets the `$ref` that type name `self` refers to.
	 * @param label		Path label for error codes.
	 */
	private jsonSelf(ctx: JsonContext, self: () => string, label: string): JsonSchema {
		// A transform can return anything, so the fields say nothing about the output.
		if (ctx.io === 'output' && this.transform) {
			return this.jsonUnsupported(ctx, 'transform', label);
		}

		return this.jsonObject(ctx, self, label);
	}

	/**
	 * JSON Schema for an object with this schema's fields.
	 */
	private jsonObject(ctx: JsonContext, self: () => string, label: string): JsonSchema {
		const properties: JsonSchema = {};
		const required: string[] = [];

		for (const [name, field] of this.fields) {
			const at = `${label}.${name}`;
			let property = this.jsonField(field, ctx, self, at);

			if (field.defaultValue !== undefined && isJsonValue(field.defaultValue)) {
				// Before 2019-09, keywords beside `$ref` are ignored.
				property =
					'$ref' in property && ctx.target === 'draft-07'
						? {allOf: [property], default: field.defaultValue}
						: {...property, default: field.defaultValue};
			}

			objectSet(properties, name, property);

			// Output always has fields with a default value.
			if (!field.optional || (ctx.io === 'output' && field.defaultValue !== undefined)) {
				required.push(name);
			}
		}

		const result: JsonSchema = {type: 'object', properties: properties};
		if (required.length > 0) {
			result.required = required;
		}

		// Unknown keys fail when strict, and are left out of output either way.
		if (this.strict || ctx.io === 'output') {
			result.additionalProperties = false;
		}

		return result;
	}

	/**
	 * JSON Schema for a field's value: any of its types. `undefined` and `?` aren't part of it:
	 * they make the field optional where it's used.
	 */
	private jsonField(field: SchemaField, ctx: JsonContext, self: () => string, label: string): JsonSchema {
		const types = field.parsed.filter((type): type is TypeSpecParsed => type !== null);
		const whole: JsonRule[] = [];
		const items: JsonRule[] = [];
		let hasItemType = false;

		// Rules check each item of an array type like `string[]`, and the whole value otherwise.
		for (const type of types) {
			if (type.name === 'undefined' && !type.array) {
				continue;
			}

			const schema = this.jsonRules(
				this.jsonType(type.name, field, ctx, self, label),
				field.ruleset,
				ctx,
				label
			);
			if (type.array) {
				hasItemType = true;
				items.push(schema);
			} else {
				whole.push(schema);
			}
		}

		// Array rules check the array before its items. A field can't also have a type that accepts
		// any array, like `array`, so only this branch accepts arrays.
		if (hasItemType) {
			whole.push(
				this.jsonRules(
					{type: 'array', items: jsonRuleSchema(jsonAny(items))},
					field.arrayRuleset,
					ctx,
					label
				)
			);
		}

		// A field whose only type is `undefined` has no value to describe.
		return whole.length > 0
			? jsonRuleSchema(jsonAny(whole))
			: this.jsonUnsupported(ctx, 'undefined', label);
	}

	/**
	 * `schema` with what `ruleset` accepts added. `false` when no value `schema` accepts passes the
	 * rules, like an `int` with a `length` rule.
	 *
	 * Rules are described for the JSON type `schema` accepts. Enum values are known, so the rules
	 * pick the ones that pass. Rules aren't added for `null`, which schemas never check with rules,
	 * a schema without one type, like `{}`, or in output, for objects: output leaves out unknown
	 * keys the rules saw.
	 * @throws JsonSchemaUnsupported		With flag `rules: 'strict'`, for a matcher that can't be
	 * 										described.
	 */
	private jsonRules(
		schema: JsonRule,
		ruleset: Ruleset<unknown>,
		ctx: JsonContext,
		label: string
	): JsonRule {
		if (ruleset.size() === 0 || typeof schema === 'boolean') {
			return schema;
		}

		if (Array.isArray(schema.enum)) {
			const values = schema.enum.filter((value) => value === null || ruleset.verify(value).ok);
			return values.length === 0 ? false : {...schema, enum: values};
		}

		const type = jsonValueType(schema);
		if (type === null || type === 'null' || (type === 'object' && ctx.io === 'output')) {
			return schema;
		}

		const rules = rulesetJson(ruleset, type);
		if (ctx.rules === 'strict' && rules.missing.length > 0) {
			throw new JsonSchemaUnsupported(`rule:${rules.missing[0]}`, label);
		}

		// Before 2019-09, keywords beside `$ref` are ignored.
		if ('$ref' in schema && ctx.target === 'draft-07' && typeof rules.schema !== 'boolean') {
			return {allOf: [schema, rules.schema]};
		}

		return jsonAll([schema, rules.schema]);
	}

	/**
	 * JSON Schema for one of a field's types.
	 */
	private jsonType(
		name: string,
		field: SchemaField,
		ctx: JsonContext,
		self: () => string,
		label: string
	): JsonSchema {
		if (name === 'self') {
			return {$ref: self()};
		}

		if (name === 'array') {
			const items = this.tupleItems.get(field);
			if (items) {
				return this.jsonTuple(items, ctx, self, label);
			}
		}

		if (name === 'object') {
			const schema = this.objectSchemas.get(field);
			if (schema) {
				// Inline fields are part of this schema. A given schema stands by itself.
				return schema instanceof Schema && schema.ownerSelf
					? schema.jsonObject(ctx, self, label)
					: this.jsonRef(schema, ctx, label);
			}

			const valueField = this.recordValues.get(field);
			if (valueField) {
				return {
					type: 'object',
					additionalProperties: this.jsonField(valueField, ctx, self, `${label}.*`)
				};
			}

			const variants = this.objectVariants.get(field);
			if (variants) {
				return this.jsonVariants(variants, ctx, self, label);
			}
		}

		if (isTypeName(name)) {
			const schema = jsonSchemaTypes[name];
			return schema ? {...schema} : this.jsonUnsupported(ctx, name, label);
		}

		const values = this.custom.enums.get(name);
		if (values) {
			const list = [...values];
			return list.every((value) => isJsonValue(value))
				? {enum: list}
				: this.jsonUnsupported(ctx, `enum:${name}`, label);
		}

		// Custom types are described by the built-in type they narrow, with the rules of each type
		// in the chain, from the built-in type up. A `verify` function can change the value, so
		// rules after one don't describe the input.
		const def = this.custom.types.get(name);
		if (def) {
			const schema = jsonSchemaTypes[def.root];
			if (!schema) {
				return this.jsonUnsupported(ctx, def.root, label);
			}

			let result: JsonRule = {...schema};
			for (const link of [...def.ancestors].reverse().concat(name)) {
				const linkDef = this.custom.types.get(link);
				if (!linkDef) {
					break;
				}

				result = this.jsonRules(result, linkDef.ruleset, ctx, label);
				if (linkDef.verify) {
					break;
				}
			}

			return jsonRuleSchema(result);
		}

		const schema = this.custom.schemas.get(name);
		if (schema) {
			return this.jsonRef(schema, ctx, label);
		}

		// A verifier is a function, so what it accepts isn't known.
		return this.jsonUnsupported(ctx, `verifier:${name}`, label);
	}

	/**
	 * `$ref` to another schema, which is added to the document's definitions the first time.
	 */
	private jsonRef(schema: CustomSchema, ctx: JsonContext, label: string): JsonSchema {
		if (!(schema instanceof Schema)) {
			return this.jsonUnsupported(ctx, 'schema', label);
		}

		if (schema === ctx.root) {
			return {$ref: '#'};
		}

		const prefix = ctx.target === 'draft-07' ? '#/definitions/' : '#/$defs/';
		let def = ctx.defs.get(schema);
		if (!def) {
			// Added before its fields are converted, so a schema that refers to itself ends.
			def = {name: jsonSchemaDefName(schema.name, ctx.names), schema: {}};
			ctx.names.add(def.name);
			ctx.defs.set(schema, def);

			const ref = `${prefix}${def.name}`;
			def.schema = schema.jsonSelf(ctx, () => ref, schema.name);
		}

		return {$ref: `${prefix}${def.name}`};
	}

	/**
	 * JSON Schema for a tuple: an array with a spec for each position.
	 */
	private jsonTuple(
		items: readonly SchemaField[],
		ctx: JsonContext,
		self: () => string,
		label: string
	): JsonSchema {
		const schemas = items.map((item, i) => this.jsonField(item, ctx, self, `${label}.[${i}]`));
		const required = items.filter((item) => !item.optional).length;

		return ctx.target === 'draft-07'
			? {
					type: 'array',
					items: schemas,
					additionalItems: false,
					minItems: required,
					maxItems: items.length
				}
			: {type: 'array', prefixItems: schemas, items: false, minItems: required, maxItems: items.length};
	}

	/**
	 * JSON Schema for an object with variants: one of the variants' objects, each with the
	 * discriminator set to the variant's name.
	 */
	private jsonVariants(
		variants: ObjectVariants,
		ctx: JsonContext,
		self: () => string,
		label: string
	): JsonSchema {
		const key = variants.discriminator;
		const options: JsonSchema[] = [];

		for (const [name, schema] of variants.schemas) {
			const at = `${label}.${name}`;
			if (!(schema instanceof Schema) || (ctx.io === 'output' && schema.transform)) {
				options.push(
					this.jsonUnsupported(ctx, schema instanceof Schema ? 'transform' : 'schema', at)
				);
				continue;
			}

			// An inline variant's `self` is this schema's. A given schema's `self` is its own.
			const inner = schema;
			const variantSelf = inner.ownerSelf
				? self
				: (): string => String(this.jsonRef(inner, ctx, at).$ref);
			const body = inner.jsonObject(ctx, variantSelf, at);
			const properties: JsonSchema = {};

			objectSet(properties, key, {const: name});
			for (const [property, value] of Object.entries(body.properties as JsonSchema)) {
				objectSet(properties, property, value);
			}

			options.push({
				...body,
				properties: properties,
				required: [key, ...((body.required as string[] | undefined) ?? [])]
			});
		}

		return options.length === 1 ? options[0] : {oneOf: options};
	}

	/**
	 * For a part JSON Schema can't describe: `{}`, which accepts any value, when flag
	 * `unsupported` is `'any'`. Otherwise conversion fails.
	 * @throws JsonSchemaUnsupported
	 */
	private jsonUnsupported(ctx: JsonContext, what: string, label: string): JsonSchema {
		if (ctx.unsupported === 'any') {
			return {};
		}

		throw new JsonSchemaUnsupported(what, label);
	}

	/**
	 * Create a schema without throwing. Same as `new Schema(init)`, but an invalid definition
	 * gives a failed result with error code `schemas:<name>|invalid_schema` and a `message` that
	 * says what's wrong, in place of an exception. Use it for definitions that aren't written in
	 * code, like ones loaded from a file or database, which TypeScript can't check.
	 *
	 * @example
	 * ```typescript
	 * const created = Schema.create(JSON.parse(text) as SchemaInit);
	 * if (created.ok) {
	 * 	created.data.verify(input);
	 * } else {
	 * 	created.errorCode; // 'schemas:User|invalid_schema'
	 * 	created.message; // "Schema 'User' field 'age' has unsupported type 'float'."
	 * }
	 * ```
	 */
	public static create<
		const FieldsT extends SchemaFields<TypeName | 'self' | SchemaCustomName<CustomT>>,
		const CustomT extends SchemaCustom = Record<never, never>,
		OutputT = SchemaFieldsOutput<FieldsT, CustomT>
	>(init: SchemaInit<FieldsT, CustomT, OutputT>): SchemaCreateResult<Schema<FieldsT, CustomT, OutputT>> {
		try {
			return resultOk(new Schema<FieldsT, CustomT, OutputT>(init));
		} catch (e: unknown) {
			const name: unknown = (init as {name?: unknown} | null | undefined)?.name;
			const message = e instanceof Error ? e.message : String(e);

			return schemaCreateFail(
				schemaError('invalid_schema', typeof name === 'string' ? name : ''),
				message
			);
		}
	}

	private mkFields(fields: unknown, custom: SchemaCustom | undefined): Map<string, SchemaField> {
		if (!isDataObject(fields)) {
			throw new Error(`Schema '${this.name}' fields must be an object keyed by field name.`);
		}

		const result = new Map<string, SchemaField>();

		for (const [name, spec] of Object.entries(fields)) {
			if (name === '') {
				throw new Error(`Schema '${this.name}' has a field with an empty name.`);
			}

			const prefix = `Schema '${this.name}' field '${name}'`;
			const field = this.mkField(prefix, name, spec, custom);

			// A default is only used when the field is absent, and a required field can't be, so
			// the default would never apply and absent input would fail as `Required`.
			if (field.defaultValue !== undefined && !field.optional) {
				throw new Error(
					`${prefix} has a default value but isn't optional, so the default would never be ` +
						`used. Add '?' to its type, like 'string?'.`
				);
			}

			result.set(name, field);
		}

		return result;
	}

	/**
	 * Create a field from its spec and check it. Also creates what its `object` type needs: the
	 * schema for its `fields` or `schema`, or the field for its record `values`.
	 * @param prefix		Start of constructor error messages, naming the field.
	 */
	private mkField(
		prefix: string,
		name: string,
		spec: unknown,
		custom: SchemaCustom | undefined
	): SchemaField {
		if (typeof spec === 'object' && spec !== null && !Array.isArray(spec)) {
			// An ignored option, like `optional: true`, would leave the field stricter or looser
			// than it was written to be, without any sign.
			const unknown = unknownOption(spec, schemaFieldOptions);
			if (unknown !== null) {
				throw new Error(
					`${prefix} has unknown option '${unknown}'.${schemaFieldOptionHint(unknown)}`
				);
			}
		}

		const field = new SchemaField(name, spec as SchemaFieldSpec<string>);
		if (field.types.length === 0) {
			throw new Error(`${prefix} has no types.`);
		}

		if (field.types.includes('')) {
			throw new Error(`${prefix} has an empty type in a union, like 'string |'.`);
		}

		field.parsed.forEach((type, i) => {
			if (!type) {
				throw new Error(`${prefix} has an invalid type '${field.types[i]}'.`);
			}

			if (!this.supportsType(type.name)) {
				throw new Error(`${prefix} has unsupported type '${type.name}'.`);
			}
		});

		this.checkOverlap(prefix, field);

		if (field.arrayRuleset.size() > 0 && !field.parsed.some((type) => type?.array === true)) {
			throw new Error(
				`${prefix} has arrayRules but no array type, like 'string[]'. Use 'rules' for other types.`
			);
		}

		if (field.tupleItems !== undefined) {
			this.tupleItems.set(field, this.mkTupleItems(prefix, field, custom));
		}

		const options: string[] = [];
		if (field.nestedFields !== undefined) {
			options.push('fields');
		}
		if (field.nestedSchema !== undefined) {
			options.push('a schema');
		}
		if (field.recordValues !== undefined) {
			options.push('values');
		}
		if (field.variants !== undefined) {
			options.push('variants');
		}

		if (field.discriminator !== undefined && field.variants === undefined) {
			throw new Error(`${prefix} has a discriminator but no variants.`);
		}

		if (options.length === 0) {
			return field;
		}

		if (options.length > 1) {
			const listed =
				options.length === 2
					? `both ${options.join(' and ')}`
					: `${options.slice(0, -1).join(', ')}, and ${options[options.length - 1]}`;
			throw new Error(`${prefix} has ${listed}. Use one.`);
		}

		if (!field.parsed.some((type) => type?.name === 'object')) {
			throw new Error(`${prefix} has ${options[0]} but no 'object' type.`);
		}

		if (field.recordValues !== undefined) {
			const valueField = this.mkField(`${prefix} values`, name, field.recordValues, custom);
			if (valueField.defaultValue !== undefined) {
				throw new Error(`${prefix} values can't have a default value.`);
			}

			this.recordValues.set(field, valueField);
			return field;
		}

		if (field.variants !== undefined) {
			this.objectVariants.set(field, this.mkVariants(prefix, field, custom));
			return field;
		}

		this.objectSchemas.set(field, this.mkObjectSchema(prefix, field, custom));
		return field;
	}

	/**
	 * Create the schemas for an object type's variants and check them. Inline variants share this
	 * schema's custom types, `strict` setting, and logger, like inline objects.
	 */
	private mkVariants(prefix: string, field: SchemaField, custom: SchemaCustom | undefined): ObjectVariants {
		const discriminator = field.discriminator;
		if (typeof discriminator !== 'string' || discriminator === '') {
			throw new Error(
				`${prefix} has variants but no discriminator, the key whose value picks a variant.`
			);
		}

		if (!isDataObject(field.variants) || Object.keys(field.variants).length === 0) {
			throw new Error(`${prefix} variants must be an object keyed by discriminator value.`);
		}

		const schemas = new Map<string, CustomSchema>();

		for (const [name, variant] of Object.entries(field.variants)) {
			const at = `${prefix} variant '${name}'`;
			const def = variant as {fields?: unknown; schema?: unknown} | null;
			const unknown = isDataObject(def) ? unknownOption(def, schemaVariantOptions) : null;
			if (unknown !== null) {
				throw new Error(
					`${at} has unknown option '${unknown}'. A variant has 'fields' or a 'schema'.`
				);
			}

			const hasFields = def?.fields !== undefined;
			const hasSchema = def?.schema !== undefined;

			if (hasFields === hasSchema) {
				throw new Error(`${at} must have fields or a schema.`);
			}

			let schema: CustomSchema;
			if (hasSchema) {
				schema = def?.schema as CustomSchema;
				if (typeof schema?.verifyAt !== 'function') {
					throw new Error(`${at} schema is not a schema.`);
				}
			} else {
				if (
					isDataObject(def?.fields) &&
					Object.prototype.hasOwnProperty.call(def?.fields, discriminator)
				) {
					throw new Error(
						`${at} has a field named '${discriminator}', the discriminator. Leave it out.`
					);
				}

				const inline = new Schema<SchemaFields<string>, SchemaCustom, unknown>({
					name: `${this.name}.${field.name}.${name}`,
					fields: def?.fields as SchemaFields<string>,
					custom: custom,
					strict: this.strict,
					log: this.log
				});
				inline.ownerSelf = (): FieldsVerifier => this.selfVerifier();
				schema = inline;
			}

			if (schema instanceof Schema && schema.fields.has(discriminator)) {
				throw new Error(
					`${at} has a field named '${discriminator}', the discriminator. Leave it out.`
				);
			}

			schemas.set(name, schema);
		}

		return {discriminator: discriminator, schemas: schemas};
	}

	/**
	 * Throw when a field lists a type and a wider type that contains it, like `string` and
	 * `phone`. Types are tried in order and the first match wins, so the wider type would accept
	 * every value the narrower one should check, in either order.
	 */
	private checkOverlap(prefix: string, field: SchemaField): void {
		const types = field.parsed.filter((type): type is TypeSpecParsed => type !== null);

		for (const a of types) {
			for (const b of types) {
				if (a !== b && a.array === b.array && this.containsType(a.name, b.name, field)) {
					throw new Error(
						`${prefix} lists '${a.name}' and '${b.name}'. Every '${b.name}' value is also a ` +
							`'${a.name}' value, so the field would accept any '${a.name}' without checking it ` +
							`as a '${b.name}'. List only one of them.`
					);
				}
			}
		}

		// Arrays matching no item type are checked as a whole, so these accept any array.
		const item = types.find((type) => type.array);
		const whole = types.find(
			(type) =>
				!type.array &&
				(type.name === 'iterable' || (type.name === 'array' && field.tupleItems === undefined))
		);
		if (item && whole) {
			throw new Error(
				`${prefix} lists '${whole.name}' and '${item.name}[]'. Every array is also a ` +
					`'${whole.name}' value, so the field would accept any array without checking its items. ` +
					`List only one of them.`
			);
		}
	}

	/**
	 * `true` when every value of type `sub` is also a value of type `sup`.
	 */
	private containsType(sup: string, sub: string, field: SchemaField): boolean {
		if (sup === sub) {
			return false;
		}

		// A custom type contains the custom types built on it, like `phone` contains `mobile`.
		if (!isTypeName(sup)) {
			return this.custom.types.get(sub)?.ancestors.includes(sup) === true;
		}

		// `object` with `fields`, `schema`, or `values` describes one shape, not every object.
		const shaped =
			field.nestedFields !== undefined ||
			field.nestedSchema !== undefined ||
			field.recordValues !== undefined ||
			field.variants !== undefined;
		if (sup === 'object' && shaped) {
			return false;
		}

		if (isTypeName(sub)) {
			return builtinWider[sub].includes(sup);
		}

		const values = this.custom.enums.get(sub);
		if (values) {
			return [...values].every((value) => typeCheck(sup, value));
		}

		const def = this.custom.types.get(sub);
		if (def) {
			return sup === def.root || builtinWider[def.root].includes(sup);
		}

		return sup === 'object' && (sub === 'self' || this.custom.schemas.has(sub));
	}

	/**
	 * Create the fields for a tuple's items and check them.
	 */
	private mkTupleItems(
		prefix: string,
		field: SchemaField,
		custom: SchemaCustom | undefined
	): SchemaField[] {
		if (!field.parsed.some((type) => type?.name === 'array')) {
			throw new Error(`${prefix} has items but no 'array' type.`);
		}

		if (!Array.isArray(field.tupleItems) || field.tupleItems.length === 0) {
			throw new Error(`${prefix} items must be a list of item specs.`);
		}

		const items = field.tupleItems.map((spec, i) =>
			this.mkField(`${prefix} item ${i}`, field.name, spec, custom)
		);

		items.forEach((item, i) => {
			if (item.defaultValue !== undefined) {
				throw new Error(`${prefix} item ${i} can't have a default value.`);
			}

			// Like TypeScript tuples, only the last items can be optional.
			if (!item.optional && i > 0 && items[i - 1].optional) {
				throw new Error(`${prefix} item ${i} is required after an optional item.`);
			}
		});

		return items;
	}

	/**
	 * Create the schema for a field's `object` type from its `fields`, or check its `schema`.
	 * Inline fields share this schema's custom types, `strict` setting, and logger.
	 */
	private mkObjectSchema(
		prefix: string,
		field: SchemaField,
		custom: SchemaCustom | undefined
	): CustomSchema {
		if (field.nestedSchema !== undefined) {
			const schema = field.nestedSchema as CustomSchema | null;
			if (typeof schema?.verifyAt !== 'function') {
				throw new Error(`${prefix} schema is not a schema.`);
			}

			return schema;
		}

		const inline = new Schema<SchemaFields<string>, SchemaCustom, unknown>({
			name: `${this.name}.${field.name}`,
			fields: field.nestedFields as SchemaFields<string>,
			custom: custom,
			strict: this.strict,
			log: this.log
		});
		inline.ownerSelf = (): FieldsVerifier => this.selfVerifier();
		return inline;
	}

	private supportsType(name: string): boolean {
		return name === 'self' || isTypeName(name) || this.custom.has(name);
	}

	/**
	 * Verifier for type name `self`: this schema's fields, or for an inline object or variant,
	 * the fields of the outermost schema it's part of.
	 */
	private selfVerifier(): FieldsVerifier {
		return this.ownerSelf
			? this.ownerSelf()
			: (data: unknown, at: SchemaAt): SchemaResult<unknown> => this.verifyFieldsAt(data, at);
	}

	/**
	 * Verify `data` against the schema. When it passes, `data` is the verified output, a new
	 * object with the schema's fields. When it fails, `errors` lists what failed, each with an
	 * `errorCode` saying why and a `path` saying where, and `errorCode` and `path` are the first
	 * error's.
	 *
	 * Every field, array item, and nested object is checked, so `errors` has every error, unless
	 * `allErrors` is `false` or `maxErrors` is reached. Problems with the input as a whole, like a value that isn't an
	 * object or a failed field count, stop verification at once with one error.
	 * @param data		Value to verify.
	 * @param flags		(optional) Flags like `allErrors` and `minFieldCount`.
	 */
	public verify(data: unknown, flags?: SchemaVerifyFlags): SchemaResult<OutputT> {
		const allErrors = typeof flags?.allErrors === 'boolean' ? flags.allErrors : this.allErrors;
		const maxErrors = isUInt(flags?.maxErrors) ? flags.maxErrors : this.maxErrors;
		return this.verifyAt(data, {
			root: this.name,
			path: [],
			flags: {...flags, allErrors: allErrors, maxErrors: maxErrors}
		});
	}

	/**
	 * Verify `data` as a nested object at `at`.
	 * @internal
	 */
	public verifyAt(data: unknown, at: SchemaAt): SchemaResult<OutputT> {
		return this.guardDepth(data, at, (inner) => this.verifyObjectAt(data, inner, true));
	}

	/**
	 * Verify `data` with this schema's fields, without its transform. Values of type `self` are
	 * verified this way, so their type is the fields' type. The transform applies where the
	 * schema itself is used.
	 */
	private verifyFieldsAt(data: unknown, at: SchemaAt): SchemaResult<unknown> {
		return this.guardDepth(data, at, (inner) => this.verifyObjectAt(data, inner, false));
	}

	/**
	 * Run `verify` unless `data` is an object that contains itself or is nested too deeply.
	 */
	private guardDepth<ResultT>(
		data: unknown,
		at: SchemaAt,
		verify: (at: SchemaAt) => SchemaResult<ResultT>
	): SchemaResult<ResultT> {
		if (typeof data !== 'object' || data === null) {
			return verify(at);
		}

		// Verification is depth first, so the set holds the objects from the root to this one.
		const ancestors = at.ancestors ?? new Set<object>();
		const maxDepth = at.maxDepth ?? new SchemaVerifyConfig(at.flags).maxDepth;

		// An object that contains itself would be verified forever by a schema that refers to
		// itself with `self`, and deep input would exhaust the call stack.
		if (ancestors.has(data)) {
			return schemaResultFail([this.error(at, 'circular_reference', at.path, 'Circular reference')]);
		}
		if (maxDepth > 0 && ancestors.size >= maxDepth) {
			return schemaResultFail([
				this.error(at, 'max_depth_exceeded', at.path, `Nested more than ${maxDepth} objects deep`)
			]);
		}

		ancestors.add(data);
		try {
			return verify({...at, ancestors: ancestors, maxDepth: maxDepth});
		} finally {
			ancestors.delete(data);
		}
	}

	private verifyObjectAt(data: unknown, at: SchemaAt, transform: boolean): SchemaResult<OutputT> {
		const checked = this.check(data, at);
		if (!checked.ok) {
			return schemaResultFail(checked.errors, checked.truncated === true);
		}

		if (!transform || !this.transform) {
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

			const failed: Collected = {errors: [], truncated: false};

			if (this.strict) {
				for (const key of dataKeys) {
					if (this.fields.has(key)) {
						continue;
					}

					if (
						this.collect(
							failed,
							[this.error(at, 'unknown_field', [...path, key], 'Unknown field')],
							false,
							at
						)
					) {
						return {ok: false, errors: failed.errors, truncated: failed.truncated};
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
					if (
						this.collect(
							failed,
							this.withFieldMessage(field, fieldPath, verified.errors),
							verified.truncated,
							at
						)
					) {
						return {ok: false, errors: failed.errors, truncated: failed.truncated};
					}

					continue;
				}

				// Fields absent from input (allowed by an optional field type) are left out of
				// output, unless the field has a default value to use in their place.
				if (value !== undefined || field.defaultValue !== undefined) {
					objectSet(output, name, verified.data);
				}
			}

			if (failed.errors.length > 0) {
				return {ok: false, errors: failed.errors, truncated: failed.truncated};
			}

			// Checks read several fields, so they only run once every field is verified.
			for (const check of this.checks) {
				const error = this.checkError(check, output, at);
				if (error && this.collect(failed, [error], false, at)) {
					break;
				}
			}

			return failed.errors.length > 0
				? {ok: false, errors: failed.errors, truncated: failed.truncated}
				: {ok: true, data: output};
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

		// Array rules come first, and an array that fails them isn't checked further. A rule like
		// a maximum length then also limits the work done for the array's items.
		if (Array.isArray(input) && hasItemType && field.arrayRuleset.size() > 0) {
			const error = this.rulesError(field.arrayRuleset, input, path, at);
			if (error) {
				return {ok: false, errors: [error]};
			}
		}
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
		const failed: Collected = {errors: [], truncated: false};
		const items: unknown[] = perItem && Array.isArray(input) ? input : [input];
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			const itemPath = perItem ? [...path, i] : path;

			// Types already accepted these as intentionally empty. Rules describe content.
			if (item === null || item === undefined) {
				continue;
			}

			const error = this.rulesError(field.ruleset, item, itemPath, at);
			if (!error) {
				continue;
			}

			if (this.collect(failed, [error], false, at)) {
				break;
			}
		}

		return failed.errors.length > 0
			? {ok: false, errors: failed.errors, truncated: failed.truncated}
			: verified;
	}

	/**
	 * Run one of the schema's checks on the verified fields. Returns the error when it fails, or
	 * `null` when it passes. Checks are caller code: one that throws, or returns a promise or
	 * anything else that isn't a boolean, fails.
	 */
	private checkError(check: SchemaCheck, data: Record<string, unknown>, at: SchemaAt): SchemaError | null {
		const path = [...at.path, ...(check.path ?? [])];

		try {
			const result: unknown = check.check(data);
			if (result === true) {
				return null;
			}

			if (result === false) {
				return this.error(
					at,
					`check_failed:${check.name}`,
					path,
					check.message ?? `Invalid ${check.name}`
				);
			}

			const code =
				typeof (result as {then?: unknown})?.then === 'function' ? 'check_async' : 'check_bad_result';
			return this.error(at, `${code}:${check.name}`, path, UNVERIFIABLE);
		} catch (e: unknown) {
			this.logException(`check '${check.name}'`, e);
			return this.error(at, 'exception', path, UNVERIFIABLE, `check:${check.name}`);
		}
	}

	/**
	 * Check `value` with a field's rules. Returns the error when they fail, or `null` when they
	 * pass. The error's code lists the failed matchers and leaves out the value, because codes
	 * are logged and stored.
	 */
	private rulesError(
		ruleset: Ruleset<unknown>,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt
	): SchemaError | null {
		const result = ruleset.verify(value, {valueLabel: this.pathLabel(at, path), omitValues: true});
		if (result.ok) {
			return null;
		}

		// `rules_` codes mean a rule failed. Other codes are exceptions.
		const ruleFailed = result.errorCode.startsWith('rules_');
		const code = ruleFailed
			? `ruleset_fail:[${result.report.failedMatchers.join(',')}]`
			: result.errorCode;
		const message = ruleFailed ? schemaJoinMessages(result.report.messages, ', and ') : '';

		return this.error(at, code, path, message !== '' ? message : UNVERIFIABLE);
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
		const items: unknown[] = [];
		const failed: Collected = {errors: [], truncated: false};

		for (let i = 0; i < values.length; i++) {
			const result = this.verifyFieldValue(field, values[i], [...path, i], true, at);
			if (!result.ok) {
				if (this.collect(failed, result.errors, result.truncated, at)) {
					break;
				}

				continue;
			}

			items.push(result.data);
		}

		return failed.errors.length > 0
			? {ok: false, errors: failed.errors, truncated: failed.truncated}
			: {ok: true, data: items};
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
			const result = this.verifyValue(type.name, value, path, at, field);

			// Greedy: use the result from the first type that passes.
			if (result.ok) {
				return result;
			}

			firstFail ??= result;

			// An object that fails a child schema failed inside that schema. That error says more
			// than a type mismatch from another type in the union.
			// Same for a value of the right kind that fails a shape the field describes.
			const failedShape =
				(isDataObject(value) &&
					(this.custom.schemas.has(type.name) ||
						type.name === 'self' ||
						(type.name === 'object' &&
							(this.objectSchemas.has(field) ||
								this.recordValues.has(field) ||
								this.objectVariants.has(field))))) ||
				(Array.isArray(value) && type.name === 'array' && this.tupleItems.has(field));
			if (!schemaFail && failedShape) {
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
	 * @param field		(optional) Field being verified. Its `fields`, `schema`, or `values` describe
	 *					its `object` type.
	 */
	private verifyValue(
		name: string,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt,
		field?: SchemaField
	): Checked {
		if (name === 'array' && field) {
			const items = this.tupleItems.get(field);
			if (items) {
				return this.verifyTuple(items, value, path, at);
			}
		}

		if (name === 'object' && field) {
			const objectSchema = this.objectSchemas.get(field);
			if (objectSchema) {
				return this.verifyNested(objectSchema, value, path, at);
			}

			const valueField = this.recordValues.get(field);
			if (valueField) {
				return this.verifyRecord(valueField, value, path, at);
			}

			const variants = this.objectVariants.get(field);
			if (variants) {
				return this.verifyVariants(variants, value, path, at);
			}
		}

		if (isTypeName(name)) {
			return typeCheck(name, value)
				? {ok: true, data: value}
				: this.mismatch(at, `field_does_not_support_value_type:${valueTypeLabel(value)}`, path);
		}

		if (name === 'self') {
			return this.verifyNested({verifyAt: this.selfVerifier()}, value, path, at);
		}

		const schema = this.custom.schemas.get(name);
		if (schema) {
			return this.verifyNested(schema, value, path, at);
		}

		const def = this.custom.types.get(name);
		if (def) {
			return this.verifyCustomType(name, def, value, path, at);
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
	private verifyNested(
		schema: Pick<CustomSchema, 'verifyAt'>,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt
	): Checked {
		if (!isDataObject(value)) {
			return this.mismatch(at, 'value_does_not_contain_schema_data', path, valueTypeLabel(value));
		}

		const result = schema.verifyAt(value, {
			root: at.root,
			path: path,
			ancestors: at.ancestors,
			maxDepth: at.maxDepth,
			// Field counts describe one object and stay with the schema they were given to.
			// Whether to collect every error, and how many, is the root schema's choice.
			flags: {
				failOnEmptyInputObject: at.flags?.failOnEmptyInputObject,
				failOnEmptySchema: at.flags?.failOnEmptySchema,
				allErrors: this.collectsAll(at),
				maxErrors: at.flags?.maxErrors
			}
		});

		if (result.ok) {
			return {ok: true, data: result.data};
		}

		return {ok: false, errors: [...result.errors], truncated: result.truncated === true};
	}

	/**
	 * Verify a record: each of the object's own keys has a value matching `valueField`. Output is
	 * a new object with the verified values. Keys with `undefined` values the field accepts are
	 * left out, like absent optional fields.
	 */
	private verifyRecord(valueField: SchemaField, value: unknown, path: SchemaPath, at: SchemaAt): Checked {
		if (!isDataObject(value)) {
			return this.mismatch(at, 'value_does_not_contain_schema_data', path, valueTypeLabel(value));
		}

		const output: Record<string, unknown> = {};
		const failed: Collected = {errors: [], truncated: false};

		for (const key of Object.keys(value)) {
			const keyPath = [...path, key];
			const verified = this.verifyField(valueField, value[key], keyPath, at);
			if (!verified.ok) {
				if (
					this.collect(
						failed,
						this.withFieldMessage(valueField, keyPath, verified.errors),
						verified.truncated,
						at
					)
				) {
					break;
				}

				continue;
			}

			if (verified.data !== undefined) {
				objectSet(output, key, verified.data);
			}
		}

		return failed.errors.length > 0
			? {ok: false, errors: failed.errors, truncated: failed.truncated}
			: {ok: true, data: output};
	}

	/**
	 * Verify a tuple: each item matches the field at its index. Missing required items fail, and
	 * so do arrays with more items. Output is a new array the same length as the input.
	 */
	private verifyTuple(
		items: readonly SchemaField[],
		value: unknown,
		path: SchemaPath,
		at: SchemaAt
	): Checked {
		if (!Array.isArray(value)) {
			return this.mismatch(at, `field_does_not_support_value_type:${valueTypeLabel(value)}`, path);
		}

		if (value.length > items.length) {
			const count = value.length;
			const max = items.length;
			return this.failed(
				at,
				`tuple_item_count_${count}_exceeds_max_${max}`,
				path,
				`Expected at most ${max} ${max === 1 ? 'item' : 'items'}, received ${count}`
			);
		}

		const output: unknown[] = [];
		const failed: Collected = {errors: [], truncated: false};

		for (let i = 0; i < items.length; i++) {
			const itemPath = [...path, i];
			const verified = this.verifyField(items[i], value[i], itemPath, at);
			if (!verified.ok) {
				if (
					this.collect(
						failed,
						this.withFieldMessage(items[i], itemPath, verified.errors),
						verified.truncated,
						at
					)
				) {
					break;
				}

				continue;
			}

			if (i < value.length) {
				output.push(verified.data);
			}
		}

		return failed.errors.length > 0
			? {ok: false, errors: failed.errors, truncated: failed.truncated}
			: {ok: true, data: output};
	}

	/**
	 * Verify a custom type: `value` must match its base type, pass its rules, then pass its
	 * `verify` function when it has one.
	 */
	private verifyCustomType(
		name: string,
		def: CustomTypeDef,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt,
		label: string = name
	): Checked {
		let current = value;
		const baseDef = this.custom.types.get(def.base);

		if (baseDef) {
			// A custom base verifies first, and its output is what this type checks. Messages use
			// the field's type, so a mobile that fails phone rules is an invalid mobile.
			const base = this.verifyCustomType(def.base, baseDef, value, path, at, label);
			if (!base.ok) {
				return base;
			}

			current = base.data;
		} else if (!isTypeName(def.base) || !typeCheck(def.base, value)) {
			return this.mismatch(at, `field_does_not_support_value_type:${valueTypeLabel(value)}`, path);
		}

		if (def.ruleset.size() > 0) {
			const result = def.ruleset.verify(current, {valueLabel: name, omitValues: true});
			if (!result.ok) {
				// `rules_` codes mean a rule failed. Other codes are exceptions.
				const code = result.errorCode.startsWith('rules_')
					? `custom_type_rules_fail:${name}:[${result.report.failedMatchers.join(',')}]`
					: result.errorCode;
				return this.failed(at, code, path, `Invalid ${label}`);
			}
		}

		if (def.verify) {
			return this.verifyCustomValue(name, def.verify, current, path, at, label);
		}

		return {ok: true, data: current};
	}

	/**
	 * Verify an object with variants: its discriminator picks the variant schema that verifies
	 * the rest of its keys. Output has the discriminator first, then the variant's output.
	 */
	private verifyVariants(
		variants: ObjectVariants,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt
	): Checked {
		if (!isDataObject(value)) {
			return this.mismatch(at, 'value_does_not_contain_schema_data', path, valueTypeLabel(value));
		}

		const key = variants.discriminator;
		const keyPath = [...path, key];
		const name = Object.prototype.hasOwnProperty.call(value, key) ? value[key] : undefined;

		if (name === undefined) {
			return this.failed(at, 'missing_field_value', keyPath, 'Required');
		}

		const schema = typeof name === 'string' ? variants.schemas.get(name) : undefined;
		if (!schema) {
			const names = [...variants.schemas.keys()].map((item) => schemaLiteral(item)).join(', ');
			const received = typeof name === 'string' ? '' : `, received ${schemaReceivedLabel(name)}`;
			return this.failed(
				at,
				`value_not_in_variants:${key}`,
				keyPath,
				`Expected one of ${names}${received}`
			);
		}

		// The variant verifies the other keys, so a strict variant doesn't see the discriminator
		// as an unknown key.
		const rest: Record<string, unknown> = {};
		for (const restKey of Object.keys(value)) {
			if (restKey !== key) {
				objectSet(rest, restKey, value[restKey]);
			}
		}

		const verified = this.verifyNested(schema, rest, path, at);
		if (!verified.ok || !isDataObject(verified.data)) {
			return verified;
		}

		const output: Record<string, unknown> = {};
		objectSet(output, key, name);
		for (const outKey of Object.keys(verified.data)) {
			objectSet(output, outKey, verified.data[outKey]);
		}

		return {ok: true, data: output};
	}

	private verifyCustomValue(
		name: string,
		verifier: (value: unknown) => unknown,
		value: unknown,
		path: SchemaPath,
		at: SchemaAt,
		label: string = name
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
					? {ok: false, errors: [schemaErrorMk(result.errorCode, path, `Invalid ${label}`)]}
					: this.failed(at, `custom_type_verifier_failed:${name}`, path, `Invalid ${label}`);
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
	 * Add a failed part's errors to `into`. Returns `true` when verification should stop: it
	 * stops at the first error, or there are more errors than `maxErrors`. Collecting goes one
	 * error past the limit before stopping, so `truncated` is only set when errors were left out.
	 * @param truncated		`true` when the part already left errors out.
	 */
	private collect(
		into: Collected,
		errors: readonly SchemaError[],
		truncated: boolean | undefined,
		at: SchemaAt
	): boolean {
		arrayAppend(into.errors, errors);

		if (!this.collectsAll(at)) {
			return true;
		}

		const max = at.flags?.maxErrors;
		if (!isUInt(max) || max === 0) {
			return false;
		}

		if (truncated === true || into.errors.length > max) {
			into.errors.length = Math.min(into.errors.length, max);
			into.truncated = true;
		}

		return into.truncated;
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
			} else if (type.name === 'self' || this.custom.schemas.has(type.name)) {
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
