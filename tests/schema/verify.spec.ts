import {type Result, resultFail, resultOk} from '../../src/result';
import {type LogLike} from '@toreda/shared-types';
import {mockLog} from '../_util/log';
import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';
import {type SchemaFieldData} from '../../src/schema/field/data';
import {type SchemaInit} from '../../src/schema/init';
import {type SchemaVerifyFlags} from '../../src/schema/verify/flags';

const EMPTY_STRING = '';

type AnySchemaInit = SchemaInit<any, any, any>;

describe('Schema verification', () => {
	let base: LogLike;

	function mkSchema(fields: SchemaFieldData<any>[], init?: Partial<AnySchemaInit>): Schema<any, any, any> {
		return new Schema<any, any, any>({name: 'S', base: base, ...init, fields: fields});
	}

	async function run(
		fields: SchemaFieldData<any>[],
		data: unknown,
		init?: Partial<AnySchemaInit>,
		flags?: SchemaVerifyFlags
	): Promise<Result<any>> {
		return mkSchema(fields, init).verifyAndTransform({data: data as any, base: base, flags: flags});
	}

	beforeAll(() => {
		base = mockLog();
	});

	describe('Array types', () => {
		it(`should fail when a non-array type is given an array`, async () => {
			const result = await run([{name: 'a', types: ['string']}], {a: ['x', 'y']});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:string[]', 'S.a'));
			expect(result.ok).toBe(false);
		});

		it(`should fail when a non-array type is given an empty array`, async () => {
			const result = await run([{name: 'a', types: ['string']}], {a: []});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:array', 'S.a'));
			expect(result.ok).toBe(false);
		});

		it(`should fail when an array type is given a non-array value`, async () => {
			const result = await run([{name: 'a', types: ['string[]']}], {a: 'x'});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_type:string', 'S.a'));
			expect(result.ok).toBe(false);
		});

		it(`should succeed when an array type is given a matching array`, async () => {
			const result = await run([{name: 'a', types: ['string[]']}], {a: ['x', 'y']});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: ['x', 'y']});
		});

		it(`should succeed when an array type is given an empty array`, async () => {
			const result = await run([{name: 'a', types: ['string[]']}], {a: []});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: []});
		});

		it(`should fail with the item path when an array item doesn't match`, async () => {
			const result = await run([{name: 'a', types: ['string[]']}], {a: ['x', 5]});

			expect(result.errorCode).toBe(
				schemaError('field_does_not_support_value_type:number', 'S.a.[1]')
			);
			expect(result.ok).toBe(false);
		});

		it(`should accept both shapes when array and non-array types are declared`, async () => {
			const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['string', 'string[]']}];

			expect((await run(fields, {a: 'x'})).ok).toBe(true);
			expect((await run(fields, {a: ['x']})).ok).toBe(true);
		});

		it(`should match each item against any declared array type`, async () => {
			const result = await run([{name: 'a', types: ['string[]', 'number[]']}], {a: ['x', 5]});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});

		it(`should accept null items only when 'null[]' is declared`, async () => {
			const withNullItems = await run([{name: 'a', types: ['string[]', 'null[]']}], {a: ['x', null]});
			const withNullField = await run([{name: 'a', types: ['string[]', 'null']}], {a: ['x', null]});

			expect(withNullItems.ok).toBe(true);
			expect(withNullField.errorCode).toBe(
				schemaError('field_does_not_support_type:null', 'S.a.[1]')
			);
		});

		it(`should accept a whole array for the non-array type 'iterable'`, async () => {
			const result = await run([{name: 'a', types: ['iterable']}], {a: [1, 'x']});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: [1, 'x']});
		});

		it(`should fall back to 'iterable' when array items don't match the array type`, async () => {
			const result = await run([{name: 'a', types: ['string[]', 'iterable']}], {a: [1, 2]});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});
	});

	describe('Optional operator', () => {
		it(`should succeed when a 'type?' field is absent`, async () => {
			const result = await run([{name: 'a', types: ['string?']}], {});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({});
		});

		it(`should verify a present 'type?' value against the type`, async () => {
			const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['string?']}];

			expect((await run(fields, {a: 'x'})).ok).toBe(true);
			expect((await run(fields, {a: 5})).ok).toBe(false);
		});

		it(`should treat 'type[]?' as an optional array`, async () => {
			const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['string[]?']}];

			expect((await run(fields, {})).ok).toBe(true);
			expect((await run(fields, {a: ['x']})).ok).toBe(true);
			expect((await run(fields, {a: 'x'})).ok).toBe(false);
		});

		it(`should fail when a required field is absent`, async () => {
			const result = await run([{name: 'a', types: ['string']}], {});

			expect(result.errorCode).toBe(schemaError('missing_field_value', 'S.a'));
		});
	});

	describe('Built-in types', () => {
		it(`should accept a double for 'double'`, async () => {
			expect((await run([{name: 'a', types: ['double']}], {a: 1.5})).ok).toBe(true);
		});

		it(`should reject NaN and infinite numbers for 'float'`, async () => {
			for (const value of [NaN, Infinity, -Infinity]) {
				expect((await run([{name: 'a', types: ['float']}], {a: value})).ok).toBe(false);
			}
		});

		it(`should reject NaN and infinite numbers for 'double'`, async () => {
			for (const value of [NaN, Infinity, -Infinity]) {
				expect((await run([{name: 'a', types: ['double']}], {a: value})).ok).toBe(false);
			}
		});

		it(`should not support the removed type 'dbl'`, async () => {
			expect((await run([{name: 'a', types: ['dbl' as any]}], {a: 1.5})).ok).toBe(false);
		});

		it(`should accept a bigint for 'BigInt'`, async () => {
			const result = await mkSchema([{name: 'a', types: ['BigInt']}]).verify({
				data: {a: BigInt(1)},
				base: base
			});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});

		it(`should accept a Time object for 'time'`, async () => {
			const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['time']}];

			expect((await run(fields, {a: {type: 'Time'}})).ok).toBe(true);
			expect((await run(fields, {a: {type: 'other'}})).ok).toBe(false);
		});

		it(`should reject values that aren't Time objects for 'time'`, async () => {
			const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['time']}];

			for (const value of ['Time', {type: 'time'}, {}, 5, Object.assign(() => 1, {type: 'Time'})]) {
				expect((await run(fields, {a: value})).ok).toBe(false);
			}
		});

		it(`should not log an error when a later type in a union matches`, async () => {
			const errors: unknown[] = [];
			const quiet = {...base, error: (...args: unknown[]): void => void errors.push(args)} as any;
			const schema = new Schema<any, any, any>({
				name: 'S',
				base: quiet,
				fields: [{name: 'a', types: ['string', 'number']}]
			});

			const result = await schema.verify({data: {a: 5}, base: quiet});

			expect(result.ok).toBe(true);
			expect(errors).toHaveLength(0);
		});
	});

	describe('Constructor', () => {
		it(`should throw when a field name is empty`, () => {
			expect(() => mkSchema([{name: '', types: ['string']}])).toThrow(`empty name`);
		});

		it(`should throw when two fields share a name`, () => {
			expect(() => {
				mkSchema([
					{name: 'a', types: ['string']},
					{name: 'a', types: ['number']}
				]);
			}).toThrow(`more than one field named 'a'`);
		});

		it(`should not change the caller's types array`, () => {
			const types = ['string'];
			mkSchema([{name: 'a', types: types, type: 'number'}]);

			expect(types).toStrictEqual(['string']);
		});

		it(`should register custom verifiers provided in init`, async () => {
			const even = async (value?: unknown): Promise<Result<any>> => {
				return typeof value === 'number' && value % 2 === 0 ? resultOk(value) : resultFail('not_even');
			};
			const init: Partial<AnySchemaInit> = {custom: {verifiers: {even: even}}};
			const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['even']}];

			const pass = await run(fields, {a: 4}, init);
			const fail = await run(fields, {a: 3}, init);

			expect(pass.errorCode).toBe(EMPTY_STRING);
			expect(pass.data).toStrictEqual({a: 4});
			expect(fail.errorCode).toBe('not_even');
		});
	});

	describe('verify', () => {
		it(`should fail with code instead of throwing when init is undefined`, async () => {
			const result = await mkSchema([{name: 'a', types: ['string']}]).verify(undefined as any);

			expect(result.errorCode).toBe(schemaError('missing_argument:init', 'S'));
			expect(result.ok).toBe(false);
		});

		it(`should fail with code instead of throwing when a field name is empty`, async () => {
			const schema = mkSchema([{name: 'a', types: ['string']}]);
			const field = schema.fields.get('a')!;
			(field as any).name = '';

			const result = await schema.verify({data: {a: 'x'}, base: base});

			expect(result.errorCode).toBe(schemaError('empty_field_name', 'S'));
		});

		it(`should not read inherited object members as field values`, async () => {
			const result = await run([{name: 'toString', types: ['string', 'undefined']}], {});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({});
		});

		it(`should read inherited object member names when data defines them`, async () => {
			const result = await run([{name: 'toString', types: ['string']}], {toString: 'x'});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});

		it(`should read getters defined by a data object's class`, async () => {
			class Data {
				public get a(): string {
					return 'x';
				}
			}

			const result = await run([{name: 'a', types: ['string']}], new Data());

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: 'x'});
		});

		it(`should fail when data is a built-in object type`, async () => {
			const result = await run([{name: 'a', types: ['string', 'undefined']}], new Date());

			expect(result.errorCode).toBe(
				schemaError('data_not_schema_data_object', 'S', 'verify', 'init.data')
			);
		});

		it(`should report the child schema error when a union includes a child schema`, async () => {
			const child = mkSchema([{name: 'n', types: ['number']}], {name: 'Child'});
			const result = await run(
				[{name: 'a', types: ['string', 'child']}],
				{a: {n: 'x'}},
				{custom: {schemas: {child: child}}}
			);

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:string', 'S.a.n'));
		});
	});

	describe('Strict option', () => {
		const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['string']}];

		it(`should ignore unknown input keys by default`, async () => {
			const result = await run(fields, {a: 'x', zzz: 1});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: 'x'});
		});

		it(`should fail on unknown input keys when strict`, async () => {
			const result = await run(fields, {a: 'x', zzz: 1}, {options: {strict: true}});

			expect(result.errorCode).toBe(schemaError('unknown_field', 'S.zzz'));
			expect(result.ok).toBe(false);
		});

		it(`should succeed when strict and all input keys are schema fields`, async () => {
			const result = await run(fields, {a: 'x'}, {options: {strict: true}});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});
	});

	describe('Default values', () => {
		it(`should use the default value when an optional field is absent`, async () => {
			const result = await run([{name: 'a', types: ['string', 'undefined'], defaultValue: 'd'}], {});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: 'd'});
		});

		it(`should use the input value when present`, async () => {
			const result = await run([{name: 'a', types: ['string?'], defaultValue: 'd'}], {a: 'x'});

			expect(result.data).toStrictEqual({a: 'x'});
		});

		it(`should fail when the default value doesn't match the field types`, async () => {
			const result = await run([{name: 'a', types: ['string?'], defaultValue: 5}], {});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:number', 'S.a'));
		});

		it(`should not make a required field optional`, async () => {
			const result = await run([{name: 'a', types: ['string'], defaultValue: 'd'}], {});

			expect(result.errorCode).toBe(schemaError('missing_field_value', 'S.a'));
		});
	});

	describe('Rules', () => {
		it(`should skip rules when an accepted value is null`, async () => {
			const value = new Ruleset<any>().value();
			const result = await run(
				[{name: 'a', types: ['string', 'null'], rules: [value.has.length.greaterThan(3)]}],
				{a: null}
			);

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: null});
		});

		it(`should still apply rules to non-null values of a nullable field`, async () => {
			const value = new Ruleset<any>().value();
			const result = await run(
				[{name: 'a', types: ['string', 'null'], rules: [value.has.length.greaterThan(3)]}],
				{a: 'x'}
			);

			expect(result.ok).toBe(false);
		});
	});

	describe('Flags', () => {
		it(`should fail on an empty schema only when failOnEmptySchema is set`, async () => {
			const unset = await run([], {a: 1}, undefined, {failOnEmptyInputObject: true});
			const set = await run([], {a: 1}, undefined, {failOnEmptySchema: true});

			expect(unset.ok).toBe(true);
			expect(set.errorCode).toBe(schemaError('empty_schema_object', 'S', 'verify'));
		});

		it(`should apply failOnEmptyInputObject to child schema objects`, async () => {
			const child = mkSchema([{name: 'n', types: ['number?']}], {name: 'Child'});
			const fields: SchemaFieldData<any>[] = [{name: 'a', types: ['child']}];
			const init: Partial<AnySchemaInit> = {custom: {schemas: {child: child}}};

			const unset = await run(fields, {a: {}}, init);
			const set = await run(fields, {a: {}}, init, {failOnEmptyInputObject: true});

			expect(unset.ok).toBe(true);
			expect(set.errorCode).toBe(schemaError('empty_input_object', 'S.a', 'verify'));
		});

		it(`should not apply field count flags to child schema objects`, async () => {
			const child = mkSchema([{name: 'n', types: ['number']}], {name: 'Child'});
			const result = await run(
				[
					{name: 'a', types: ['child']},
					{name: 'b', types: ['string']}
				],
				{a: {n: 1}, b: 'x'},
				{custom: {schemas: {child: child}}},
				{minFieldCount: 2}
			);

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});
	});

	describe('verifyAndTransform', () => {
		it(`should use the schema path in the error when the transform returns null`, async () => {
			const result = await run(
				[{name: 'a', types: ['string']}],
				{a: 'x'},
				{transformOutput: async () => resultOk(null)}
			);

			expect(result.errorCode).toBe(schemaError('null_transform_output', 'S.verify'));
		});

		it(`should use the schema path in the error when the transform throws`, async () => {
			const result = await run(
				[{name: 'a', types: ['string']}],
				{a: 'x'},
				{
					transformOutput: async () => {
						throw new Error('boom');
					}
				}
			);

			expect(result.errorCode).toBe(schemaError('exception', 'S.verify', 'error: boom.'));
		});

		it(`should not add the schema name to the path for child schemas`, async () => {
			const result = await mkSchema([{name: 'a', types: ['string']}]).verifyAndTransform({
				data: {},
				base: base,
				childSchema: true
			});

			expect(result.errorCode).toBe(schemaError('missing_field_value', 'a'));
		});
	});
});
