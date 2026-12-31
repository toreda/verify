/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2027 Toreda, Inc.
 *
 *	Permission is hereby granted, free of charge, to any person obtaining a copy
 *	of this software and associated documentation files (the "Software"), to deal
 *	in the Software without restriction, including without limitation the rights
 *	to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *	copies of the Software, and to permit persons to whom the Software is
 *	furnished to do so, subject to the following conditions:
 *
 * 	The above copyright notice and this permission notice shall be included in all
 * 	copies or substantial portions of the Software.
 *
 * 	THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *	IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *	FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * 	AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *	LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *	OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * 	SOFTWARE.
 *
 */

import {Fate} from '@toreda/fate';
import {SchemaField} from './schema/field';
import {schemaError} from './schema/error';
import {type SchemaFieldType} from './schema/field/type';
import {SchemaConfig} from './schema/config';
import {type LogLike} from '@toreda/shared-types';
import {type SchemaInit} from './schema/init';
import {type SchemaOutputTransformer} from './schema/output/transformer';
import {type SchemaData} from './schema/data';
import {transformVerified} from './transform/verified';
import {schemaVerifiedMk} from './schema/verified/mk';
import {stringValue} from '@toreda/strong-types';
import {type SchemaFieldData} from './schema/field/data';
import {CustomTypes} from './custom/types';
import {builtinTypes} from './builtin/types';
import {valueTypeLabel} from './value/type/label';
import {Tracer} from './tracer';
import {type SchemaVerifyInit} from './schema/verify/init';
import {type SchemaVerifyField} from './schema/verify/field';
import {type SchemaVerifyFlags} from './schema/verify/flags';
import {type SchemaFieldVerified} from './schema/field/verified';
import {type SchemaVerified} from './schema/verified';
import {isSchemaDataObject} from './is/schema/data/object';
import {schemaFieldValueType, type SchemaFieldValueType} from './schema/field/value/type';
import {SchemaVerifyConfig} from './verify/config';
import {verifySchemaFieldContent} from './verify/schema/field/content';

/**
 * Base Schema class extended by user schemas.
 *
 * @category Schemas
 */
export class Schema<DataT, InputT extends SchemaData<DataT>, TransformedT = InputT> {
	public readonly schemaName: string;
	public readonly fields: Map<keyof InputT, SchemaField<InputT>>;
	public readonly cfg: SchemaConfig;
	public readonly transformOutput: SchemaOutputTransformer<DataT, TransformedT | null>;
	public readonly customTypes: CustomTypes<DataT, InputT>;
	public readonly base: LogLike;

	/**
	 * @throws Error when a field name is empty or used by more than one field.
	 */
	constructor(init: SchemaInit<DataT, InputT, TransformedT>) {
		this.schemaName = init.name;
		this.fields = this._makeFields(init.fields);
		this.cfg = new SchemaConfig(init.options);

		this.base = init.base;
		this.customTypes = new CustomTypes<DataT, InputT>({
			schemas: init.custom?.schemas,
			verifiers: init.custom?.verifiers,
			base: this.base
		});

		this.transformOutput = init.transformOutput ? init.transformOutput : transformVerified;
		this.bindActions();
	}

	private bindActions(): void {
		this.verify = this.verify.bind(this);
		this.verifyAndTransform = this.verifyAndTransform.bind(this);
		this.verifyField = this.verifyField.bind(this);
		this.verifyFieldValue = this.verifyFieldValue.bind(this);
		this.verifyFieldValues = this.verifyFieldValues.bind(this);
		this.verifyValue = this.verifyValue.bind(this);
	}

	/**
	 * Initialize schema fields from schema init data.
	 * @param fields
	 */
	private _makeFields(fields: SchemaFieldData<InputT>[]): Map<keyof InputT, SchemaField<InputT>> {
		const result = new Map<keyof InputT, SchemaField<InputT>>();

		if (!Array.isArray(fields)) {
			return result;
		}

		// Field names are compared as strings because input data keys are always strings.
		const names = new Set<string>();

		for (const data of fields) {
			const field = new SchemaField<InputT>(data);

			if (field.name === '') {
				throw new Error(`Schema '${this.schemaName}' has a field with an empty name.`);
			}

			if (names.has(field.name)) {
				throw new Error(`Schema '${this.schemaName}' has more than one field named '${field.name}'.`);
			}

			names.add(field.name);
			result.set(data.name, field);
		}

		return result;
	}

	/**
	 * Parse each type declared by `field`. Types that can't be parsed are `null`.
	 */
	private parseFieldTypes(field: SchemaField<InputT>): (SchemaFieldValueType<DataT> | null)[] {
		return field.types.map((type) => schemaFieldValueType<DataT>(type));
	}

	/**
	 * Flags a parent schema passes down to child schemas. Field counts and tracer
	 * flags describe one object and stay with the schema they were given to.
	 */
	private childFlags(flags?: SchemaVerifyFlags): SchemaVerifyFlags {
		return {
			failOnEmptyInputObject: flags?.failOnEmptyInputObject,
			failOnEmptySchema: flags?.failOnEmptySchema
		};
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
	 *
	 * @param field			Schema field to verify `value` against.
	 * @param value			Field value from input data.
	 * @param tracer		Path to the schema containing `field`.
	 * @param base
	 * @param flags			Verify flags passed down to child schemas.
	 */
	public async verifyField(
		field: SchemaField<InputT>,
		value: DataT | DataT[] | SchemaData<DataT> | SchemaData<DataT>[] | null | undefined,
		tracer: Tracer,
		base: LogLike,
		flags?: SchemaVerifyFlags
	): Promise<Fate<SchemaFieldVerified<DataT>>> {
		const fate = new Fate<SchemaFieldVerified<DataT>>();

		if (!field) {
			return fate.setErrorCode(schemaError(`missing_field`, tracer.current()));
		}

		if (field.name === '') {
			return fate.setErrorCode(schemaError(`empty_field_name`, tracer.current()));
		}

		const currPath = tracer.child(field.name);
		const types = this.parseFieldTypes(field);
		let input = value;

		if (input === undefined) {
			const optional = types.some((type) => {
				return (
					type !== null &&
					(type.allowUndefined || (type.typeId === 'undefined' && !type.mustBeArray))
				);
			});

			if (!optional) {
				return fate.setErrorCode(schemaError('missing_field_value', currPath.current()));
			}

			if (field.defaultValue === undefined) {
				return fate.setSuccess(true);
			}

			// Default values are verified the same way as input values.
			input = field.defaultValue as DataT;
		}

		const hasItemType = types.some((type) => type !== null && type.mustBeArray);
		const hasWholeType = types.some((type) => type !== null && !type.mustBeArray);
		let perItem = Array.isArray(input) && hasItemType;
		let verified: Fate<SchemaFieldVerified<DataT>>;

		if (Array.isArray(input) && hasItemType) {
			verified = await this.verifyFieldValues(field, input, currPath, base, flags);

			// Non-array types like 'iterable' can still accept the array as a whole.
			if (!verified.ok() && hasWholeType) {
				const whole = await this.verifyFieldValue(field, input, currPath, base, false, flags);

				if (whole.ok()) {
					verified = whole;
					perItem = false;
				}
			}
		} else {
			verified = await this.verifyFieldValue(field, input, currPath, base, false, flags);
		}

		if (!verified.ok()) {
			return fate.setErrorCode(verified.errorCode());
		}

		if (field.ruleset.size() > 0) {
			// Rules describe the field's element type, so arrays verified per item have
			// their rules checked per item too.
			const items: unknown[] = perItem && Array.isArray(input) ? input : [input];
			let i = 0;
			for (const item of items) {
				const itemPath = perItem ? currPath.child(`[${i}]`) : currPath;
				i++;

				// Types already accepted these as intentionally empty. Rules describe content.
				if (item === null || item === undefined) {
					continue;
				}

				// HACK: Fix as any here. Use of both generics InputT and DataT conflict here between
				// the field value and field itself. However, value is verified according to rules and
				// matches stated type if rule check succeeds.
				const result = await field.ruleset.verify(item as any, {
					valueLabel: itemPath.current()
				});

				if (result.errorCode()) {
					return fate.setErrorCode(schemaError(result.errorCode(), itemPath.current()));
				}

				const ctx = result.data;

				if (ctx?.outcome !== 'pass') {
					const matchers =
						ctx && Array.isArray(ctx.failedMatchers) ? ctx.failedMatchers.join(',') : 'unknown';
					return fate.setErrorCode(schemaError(`ruleset_fail:[${matchers}]`, itemPath.current()));
				}
			}
		}

		fate.data = verified.data;

		return fate.setSuccess(true);
	}

	/**
	 * Verify each item in `values` against the field's array types (e.g. `string[]`).
	 * Each item must match at least one of them.
	 *
	 * @param field			Schema field to verify `values` against.
	 * @param values		Array value from input data.
	 * @param tracer		Path to `field`.
	 * @param base
	 * @param flags			Verify flags passed down to child schemas.
	 */
	public async verifyFieldValues(
		field: SchemaField<InputT>,
		values: DataT[] | SchemaData<DataT>[],
		tracer: Tracer,
		base: LogLike,
		flags?: SchemaVerifyFlags
	): Promise<Fate<SchemaFieldVerified<DataT>>> {
		const fate = new Fate<SchemaFieldVerified<DataT>>();

		const hasItemType = this.parseFieldTypes(field).some((type) => type !== null && type.mustBeArray);
		if (!hasItemType) {
			return fate.setErrorCode(
				schemaError(`field_does_not_support_type:${valueTypeLabel(values)}`, tracer.current())
			);
		}

		const data: DataT[] & SchemaFieldVerified<DataT>[] = [];
		let i = 0;
		for (const value of values) {
			const result = await this.verifyFieldValue(
				field,
				value,
				tracer.child(`[${i}]`),
				base,
				true,
				flags
			);

			if (!result.ok()) {
				return fate.setErrorCode(result.errorCode());
			}

			i++;
			data.push(result.data);
		}

		fate.data = data;

		return fate.setSuccess(true);
	}

	/**
	 * Verify a single value against the field's types. The first matching type wins.
	 *
	 * @param field			Schema field to verify `value` against.
	 * @param value			Whole field value, or one item from an array field value.
	 * @param tracer		Path to `value`.
	 * @param base
	 * @param arrayItem		`true` when `value` is one item from an array field value.
	 *						Items match array types (e.g. `string[]`), everything
	 *						else matches non-array types.
	 * @param flags			Verify flags passed down to child schemas.
	 */
	public async verifyFieldValue(
		field: SchemaField<InputT>,
		value: DataT | DataT[] | SchemaData<DataT> | SchemaData<DataT>[] | null,
		tracer: Tracer,
		base: LogLike,
		arrayItem: boolean = false,
		flags?: SchemaVerifyFlags
	): Promise<Fate<SchemaFieldVerified<DataT>>> {
		const fate = new Fate<SchemaFieldVerified<DataT>>();

		if (value === null) {
			const nullable = this.parseFieldTypes(field).some((type) => {
				return type !== null && type.typeId === 'null' && type.mustBeArray === arrayItem;
			});

			if (nullable) {
				// Accepted null values pass through to verified output as null.
				fate.data = null;
				return fate.setSuccess(true);
			} else {
				return fate.setErrorCode(schemaError('field_does_not_support_type:null', tracer.current()));
			}
		}

		let firstFail: Fate<SchemaFieldVerified<DataT>> | null = null;
		let schemaFail: Fate<SchemaFieldVerified<DataT>> | null = null;

		for (const type of field.types) {
			const fieldType = schemaFieldValueType<DataT>(type);

			if (!fieldType) {
				return fate.setErrorCode(schemaError(`schema_type_invalid:${type}`, tracer.current()));
			}

			if (!this.schemaSupportsType(fieldType)) {
				base.error(`Schema does not support type: ${fieldType.typeId}`);
				return fate.setErrorCode(
					schemaError(`schema_does_not_support_type:${fieldType.typeId}`, tracer.current())
				);
			}

			if (fieldType.mustBeArray !== arrayItem) {
				continue;
			}

			const result = await this.verifyValue({
				fieldId: field.name,
				valueType: fieldType,
				data: value,
				tracer: tracer,
				base: base,
				flags: flags
			});

			// Greedy validator - use the result from the first successful validation and
			// stop iterating.
			if (result.ok()) {
				fate.data = result.data;
				return fate.setSuccess(true);
			}

			if (!firstFail) {
				firstFail = result;
			}

			// An object that fails a child schema failed inside that schema. That error says
			// more than a type mismatch from another type in the union.
			if (
				!schemaFail &&
				isSchemaDataObject<DataT>(value) &&
				this.customTypes.hasSchema(fieldType.typeId)
			) {
				schemaFail = result;
			}
		}

		const fail = schemaFail ?? firstFail;
		if (fail) {
			return fate.setErrorCode(fail.errorCode());
		}

		// No field type applies to this kind of value, e.g. an array value for a field
		// with no array types.
		return fate.setErrorCode(
			schemaError(`field_does_not_support_type:${valueTypeLabel(value)}`, tracer.current())
		);
	}

	/**
	 * Check whether `typeId` matches the name or key of a supported built-in type.
	 *
	 * @param typeId
	 */
	public isBuiltInTypeId(typeId: SchemaFieldType<DataT>): boolean {
		// built-in type names are strings. Thus, non-strings can't be used to identify
		// our built-in types. We're done here.
		if (typeof typeId !== 'string') {
			return false;
		}

		return builtinTypes<DataT>().includes(typeId);
	}

	/**
	 * Determine if type matches a built-in or custom type.
	 *
	 * @param type
	 */
	public schemaSupportsType(type: SchemaFieldValueType<DataT>): boolean {
		if (!type || typeof type.typeId !== 'string') {
			return false;
		}

		if (this.isBuiltInTypeId(type.typeId)) {
			return true;
		}

		return this.customTypes.has(type.typeId);
	}

	/**
	 * Check if `value` conforms to the built-in type `type`. Doesn't check whether
	 * the schema supports `type`.
	 *
	 * @param type			Built-in type id without array or optional operators.
	 * @param value			Value to check.
	 */
	public valueIsBuiltinType(type: SchemaFieldType<DataT>, value: unknown): value is DataT {
		return verifySchemaFieldContent<DataT>(type, value);
	}

	/**
	 * Check if value type matches type for primitives, and whether the content matches
	 * the expected range or format (if any).
	 */
	public async verifyValue(init: SchemaVerifyField<DataT>): Promise<Fate<SchemaFieldVerified<DataT>>> {
		const fate = new Fate<SchemaFieldVerified<DataT>>();

		if (!init.valueType) {
			return fate.setErrorCode(schemaError('missing_property', 'verifyValue', 'init.valueType'));
		}

		if (this.isBuiltInTypeId(init.valueType.typeId)) {
			// Value's matching a built-in type must pass verification.
			if (this.valueIsBuiltinType(init.valueType.typeId, init.data)) {
				// TODO: Add validation here. Type match does not automatically prove valid content.
				fate.data = init.data;
				return fate.setSuccess(true);
			} else {
				return fate.setErrorCode(
					schemaError(
						`field_does_not_support_value_type:${valueTypeLabel(init.data)}`,
						init.tracer.current()
					)
				);
			}
		}

		// Custom types registered with a schema verify object-shaped data.
		if (this.customTypes.hasSchema(init.valueType.typeId)) {
			if (!isSchemaDataObject<DataT>(init.data)) {
				return fate.setErrorCode(
					schemaError(
						'value_does_not_contain_schema_data',
						init.tracer.current(),
						`${valueTypeLabel(init.data)}`
					)
				);
			}

			return this.customTypes.verify({
				schemaId: init.fieldId,
				valueType: init.valueType,
				data: init.data,
				tracer: init.tracer,
				base: init.base,
				childSchema: true,
				typeId: init.valueType.typeId,
				flags: this.childFlags(init.flags)
			});
		}

		// Custom types registered with a verifier function receive the raw value,
		// which may be a primitive.
		if (this.customTypes.hasVerifier(init.valueType.typeId)) {
			return this.customTypes.verifyValue(init.valueType.typeId, init.data, init.tracer, init.base);
		}

		return fate.setErrorCode(
			schemaError(`field_does_not_support_type:${init.valueType.typeId}`, init.tracer.current())
		);
	}

	/**
	 * Get verified schema output if verification is successful. Verified output is
	 * transformed using the schema's `transformOutput` function. The transform produces
	 * `TransformedT` or `null`.
	 *
	 * @param init		Parameters needed to perform verification & transformation.
	 */
	public async verifyAndTransform(init: SchemaVerifyInit<DataT>): Promise<Fate<TransformedT | null>> {
		const fate = new Fate<TransformedT | null>();

		if (!init) {
			return fate.setErrorCode(schemaError('missing_argument:init', this.schemaName));
		}

		const parentPath = init.tracer ? init.tracer : new Tracer();
		const childPath = parentPath.child(stringValue(init.schemaId, this.schemaName));
		const currPath =
			init.childSchema === true || init.flags?.skipFirstTracerChild === true ? parentPath : childPath;

		// `base` log instance is required.
		if (!init.base) {
			return fate.setErrorCode(
				schemaError('missing_argument:init.base', currPath.child('verify').current())
			);
		}

		if (typeof this.transformOutput !== 'function') {
			return fate.setErrorCode(
				schemaError('nonfunction_argument', currPath.current(), 'transformOutput')
			);
		}

		// Verify input and return result without transform. `currPath` already contains
		// the schema name, so verify must not append it again.
		const verified = await this.verify({
			...init,
			tracer: currPath,
			flags: {...init.flags, skipFirstTracerChild: true}
		});
		if (!verified.ok()) {
			return fate.setErrorCode(verified.errorCode());
		}

		if (!verified.data) {
			return fate.setErrorCode(
				schemaError('no_transform_data_returned', currPath.child('verify').current())
			);
		}

		try {
			const result = await this.transformOutput(verified.data, init.base, currPath);
			if (result.ok()) {
				if (result.data !== null) {
					fate.data = result.data;
					fate.setSuccess(true);
				} else {
					fate.setErrorCode(
						schemaError(`null_transform_output`, currPath.child('verify').current())
					);
				}
			} else {
				fate.setErrorCode(result.errorCode());
			}
		} catch (e: unknown) {
			const msg = e instanceof Error ? e.message : 'unknown_err_type';
			fate.data = null;
			fate.setErrorCode(schemaError('exception', currPath.child('verify').current(), `error: ${msg}.`));
			init.base.error(`Exception parsing schema: ${msg}.`);
		}

		return fate;
	}

	/**
	 * Verify provided data object's structure, content, and types against this schema.
	 *
	 * @param init		Parameters needed to verify the data object.
	 */
	public async verify(init: SchemaVerifyInit<DataT>): Promise<Fate<SchemaVerified<DataT>>> {
		const fate = new Fate<SchemaVerified<DataT>>();

		if (!init) {
			return fate.setErrorCode(schemaError('missing_argument:init', this.schemaName));
		}

		const cfg = new SchemaVerifyConfig(init.flags);
		// Root schemas (no parent) use their schema name as the first path item. Child schemas DO NOT
		// set their own path because they have no way to know their property name in parent schema.
		const parentPath = init.tracer ? init.tracer : new Tracer({});
		const childPath = parentPath.child(stringValue(init.schemaId, this.schemaName));
		const currPath =
			init.childSchema === true || cfg.skipFirstTracerChild() === true ? parentPath : childPath;

		if (!init.base) {
			return fate.setErrorCode(schemaError('missing_argument', currPath.current(), 'verify', 'base'));
		}

		if (init.data === undefined || init.data === null) {
			return fate.setErrorCode(
				schemaError('missing_schema_data', currPath.current(), 'verify', 'init.data')
			);
		}

		if (!isSchemaDataObject<DataT>(init.data)) {
			return fate.setErrorCode(
				schemaError('data_not_schema_data_object', currPath.current(), 'verify', 'init.data')
			);
		}

		const data = init.data;
		const dataKeys = Object.keys(data);
		if (cfg.failOnEmptyInputObject() === true && dataKeys.length === 0) {
			return fate.setErrorCode(schemaError('empty_input_object', currPath.current(), 'verify'));
		}

		if (this.fields.size === 0 && cfg.failOnEmptySchema() === true) {
			return fate.setErrorCode(schemaError('empty_schema_object', currPath.current(), 'verify'));
		}

		// Field names are compared as strings because input data keys are always strings.
		const fieldNames = new Set<string>();
		for (const id of this.fields.keys()) {
			fieldNames.add(id.toString());
		}

		// Number of schema fields present in the input data. Input keys without a
		// matching schema field don't count toward the minimum.
		let matchedFieldCount = 0;
		for (const name of fieldNames) {
			if (Object.prototype.hasOwnProperty.call(data, name)) {
				matchedFieldCount++;
			}
		}

		if (cfg.minFieldCount() > 0 && matchedFieldCount < cfg.minFieldCount()) {
			return fate.setErrorCode(
				schemaError(
					`field_count_${matchedFieldCount}_below_min_${cfg.minFieldCount()}`,
					currPath.current(),
					'verify'
				)
			);
		}

		if (cfg.maxFieldCount() > 0 && dataKeys.length > cfg.maxFieldCount()) {
			return fate.setErrorCode(
				schemaError(
					`field_count_${dataKeys.length}_exceeds_max_${cfg.maxFieldCount()}`,
					currPath.current(),
					'verify'
				)
			);
		}

		// Strict schemas don't accept input keys without a matching schema field.
		if (this.cfg.strict() === true) {
			for (const key of dataKeys) {
				if (!fieldNames.has(key)) {
					return fate.setErrorCode(schemaError('unknown_field', currPath.child(key).current()));
				}
			}
		}

		const mapped = schemaVerifiedMk<SchemaFieldVerified<DataT>>();

		for (const [id, field] of this.fields.entries()) {
			const name = id.toString();
			// Members every object inherits (toString, constructor, ...) are not field
			// values unless the data object defines them itself.
			const inherited = name in Object.prototype && !Object.prototype.hasOwnProperty.call(data, name);
			const value = inherited ? undefined : data[name];

			const verified = await this.verifyField(field, value, currPath, init.base, init.flags);

			if (!verified.ok()) {
				return fate.setErrorCode(verified.errorCode());
			}

			// Fields absent from input (allowed by an optional field type) are omitted
			// from output instead of materializing as null, unless the field has a
			// default value to use in their place.
			if (value !== undefined || field.defaultValue !== undefined) {
				mapped.set(name, verified.data);
			}
		}

		fate.data = mapped;

		return fate.setSuccess(true);
	}
}
