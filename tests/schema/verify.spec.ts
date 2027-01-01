import {type Result, resultFail, resultOk} from '../../src/result';
import {type LogLike} from '@toreda/shared-types';
import {timeMake} from '@toreda/time';
import {type TimeLike} from '../../src/schema/infer';
import {mockLog} from '../_util/log';
import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';
import {type SchemaVerifyFlags} from '../../src/schema/verify/flags';

const EMPTY_STRING = '';

/** Field written as a list item, converted to the schema's `fields` object by `fieldsOf`. */
interface Field {
	name: string;
	types: string | string[];
	defaultValue?: unknown;
	rules?: any[];
}

type Init = {
	name?: string;
	custom?: any;
	strict?: boolean;
	log?: LogLike;
	transform?: (data: any) => unknown;
};

function fieldsOf(fields: Field[]): Record<string, unknown> {
	const result: Record<string, unknown> = {};
	for (const {name, ...config} of fields) {
		result[name] = config;
	}

	return result;
}

describe('Schema verification', () => {
	let base: LogLike;

	function mkSchema(fields: Field[], init?: Init): Schema<any, any, any> {
		return new Schema<any, any, any>({name: 'S', log: base, ...init, fields: fieldsOf(fields)});
	}

	function run(fields: Field[], data: unknown, init?: Init, flags?: SchemaVerifyFlags): Result<any> {
		return mkSchema(fields, init).verify(data, flags);
	}

	beforeAll(() => {
		base = mockLog();
	});

	describe('Array types', () => {
		it(`should fail when a non-array type is given an array`, () => {
			const result = run([{name: 'a', types: ['string']}], {a: ['x', 'y']});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:string[]', 'S.a'));
			expect(result.ok).toBe(false);
		});

		it(`should fail when a non-array type is given an empty array`, () => {
			const result = run([{name: 'a', types: ['string']}], {a: []});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:array', 'S.a'));
			expect(result.ok).toBe(false);
		});

		it(`should fail when an array type is given a non-array value`, () => {
			const result = run([{name: 'a', types: ['string[]']}], {a: 'x'});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_type:string', 'S.a'));
			expect(result.ok).toBe(false);
		});

		it(`should succeed when an array type is given a matching array`, () => {
			const result = run([{name: 'a', types: ['string[]']}], {a: ['x', 'y']});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: ['x', 'y']});
		});

		it(`should succeed when an array type is given an empty array`, () => {
			const result = run([{name: 'a', types: ['string[]']}], {a: []});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: []});
		});

		it(`should fail with the item path when an array item doesn't match`, () => {
			const result = run([{name: 'a', types: ['string[]']}], {a: ['x', 5]});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:number', 'S.a.[1]'));
			expect(result.ok).toBe(false);
		});

		it(`should accept both shapes when array and non-array types are declared`, () => {
			const fields: Field[] = [{name: 'a', types: ['string', 'string[]']}];

			expect(run(fields, {a: 'x'}).ok).toBe(true);
			expect(run(fields, {a: ['x']}).ok).toBe(true);
		});

		it(`should match each item against any declared array type`, () => {
			const result = run([{name: 'a', types: ['string[]', 'number[]']}], {a: ['x', 5]});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});

		it(`should accept null items only when 'null[]' is declared`, () => {
			const withNullItems = run([{name: 'a', types: ['string[]', 'null[]']}], {a: ['x', null]});
			const withNullField = run([{name: 'a', types: ['string[]', 'null']}], {a: ['x', null]});

			expect(withNullItems.ok).toBe(true);
			expect(withNullField.errorCode).toBe(schemaError('field_does_not_support_type:null', 'S.a.[1]'));
		});

		it(`should accept a whole array for the non-array type 'iterable'`, () => {
			const result = run([{name: 'a', types: ['iterable']}], {a: [1, 'x']});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: [1, 'x']});
		});

		it(`should reject 'iterable' next to array item types, which it would make pointless`, () => {
			expect(() => run([{name: 'a', types: ['string[]', 'iterable']}], {a: [1, 2]})).toThrow(
				`lists 'iterable' and 'string[]'`
			);
		});
	});

	describe('Optional operator', () => {
		it(`should succeed when a 'type?' field is absent`, () => {
			const result = run([{name: 'a', types: ['string?']}], {});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({});
		});

		it(`should verify a present 'type?' value against the type`, () => {
			const fields: Field[] = [{name: 'a', types: ['string?']}];

			expect(run(fields, {a: 'x'}).ok).toBe(true);
			expect(run(fields, {a: 5}).ok).toBe(false);
		});

		it(`should treat 'type[]?' as an optional array`, () => {
			const fields: Field[] = [{name: 'a', types: ['string[]?']}];

			expect(run(fields, {}).ok).toBe(true);
			expect(run(fields, {a: ['x']}).ok).toBe(true);
			expect(run(fields, {a: 'x'}).ok).toBe(false);
		});

		it(`should fail when a required field is absent`, () => {
			const result = run([{name: 'a', types: ['string']}], {});

			expect(result.errorCode).toBe(schemaError('missing_field_value', 'S.a'));
		});
	});

	describe('Built-in types', () => {
		it(`should reject NaN and infinite numbers for 'number'`, () => {
			for (const value of [NaN, Infinity, -Infinity]) {
				expect(run([{name: 'a', types: ['number']}], {a: value}).ok).toBe(false);
			}
		});

		it(`should accept a bigint for 'bigint'`, () => {
			const result = run([{name: 'a', types: ['bigint']}], {a: BigInt(1)});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});

		it(`should accept a Time from @toreda/time for 'time' and return the same Time`, () => {
			const fields: Field[] = [{name: 'a', types: ['time']}];
			const time = timeMake('s', 5);
			const typed: TimeLike = time;
			const result = run(fields, {a: typed});

			expect(result.ok).toBe(true);
			expect(result.data?.a).toBe(time);
		});

		it(`should reject values that aren't a Time for 'time', including Time-shaped JSON`, () => {
			const fields: Field[] = [{name: 'a', types: ['time']}];
			const methods = {
				units: () => 's',
				set: () => 1,
				add: () => 1,
				sub: () => 1,
				asMilliseconds: () => 1
			};

			for (const value of [
				'Time',
				{type: 'Time'},
				JSON.parse('{"type": "Time", "units": "s"}'),
				{type: 'Time', ...methods},
				Object.assign(() => 1, {type: 'Time'}),
				Object.assign(() => 1, {type: 'time', ...methods}),
				Object.assign(() => 1, {type: 'Time', ...methods, asMilliseconds: 1}),
				{},
				5
			]) {
				expect(run(fields, {a: value}).ok).toBe(false);
			}
		});

		it(`should say a Time was expected`, () => {
			const result = run([{name: 'a', types: ['time']}], {a: {type: 'Time'}});

			expect(result.ok).toBe(false);
			expect((result as {errors?: {message: string}[]}).errors?.[0].message).toBe(
				'Expected a Time, received an object'
			);
		});

		it(`should not log an error when a later type in a union matches`, () => {
			const errors: unknown[] = [];
			const quiet = {...base, error: (...args: unknown[]): void => void errors.push(args)} as any;
			const schema = new Schema({name: 'S', log: quiet, fields: {a: ['string', 'number']}});

			const result = schema.verify({a: 5});

			expect(result.ok).toBe(true);
			expect(errors).toHaveLength(0);
		});
	});

	describe('Constructor', () => {
		it(`should throw when a field name is empty`, () => {
			expect(() => mkSchema([{name: '', types: ['string']}])).toThrow(`empty name`);
		});

		it(`should throw when fields is not an object`, () => {
			expect(() => new Schema({name: 'S', fields: [{name: 'a', types: 'string'}] as any})).toThrow(
				`fields must be an object keyed by field name`
			);
		});

		it(`should throw when a field has no types`, () => {
			expect(() => mkSchema([{name: 'a', types: []}])).toThrow(`field 'a' has no types`);
		});

		it.each([
			['optional', {types: 'string', optional: true}, `unknown option 'optional'. Add '?' to the type`],
			[
				'required',
				{types: 'string', required: false},
				`unknown option 'required'. Add '?' to the type`
			],
			[
				'nullable',
				{types: 'string', nullable: true},
				`unknown option 'nullable'. Add null to the types`
			],
			['default', {types: 'string?', default: 'x'}, `unknown option 'default'. Use 'defaultValue'.`],
			['type', {type: 'string'}, `unknown option 'type'. Use 'types'.`],
			['min', {types: 'string', min: 1}, `unknown option 'min'. Use 'rules'`],
			['a key without a hint', {types: 'string', zzz: 1}, `field 'a' has unknown option 'zzz'.`],
			['an inherited name', {types: 'string', constructor: 1}, `unknown option 'constructor'.`]
		])(`should throw for unknown field option %s`, (_name, spec, message) => {
			expect(() => new Schema({name: 'S', fields: {a: spec} as any})).toThrow(message);
		});

		it(`should throw for an unknown option in nested fields, record values, and tuple items`, () => {
			const bad = {types: 'string', optional: true};
			const mk = (spec: unknown) => (): unknown => new Schema({name: 'S', fields: {a: spec} as any});

			expect(mk({types: 'object', fields: {b: bad}})).toThrow(
				`field 'b' has unknown option 'optional'`
			);
			expect(mk({types: 'object', values: bad})).toThrow(
				`field 'a' values has unknown option 'optional'`
			);
			expect(mk({types: 'array', items: [bad]})).toThrow(
				`field 'a' item 0 has unknown option 'optional'`
			);
		});

		it(`should accept every field option`, () => {
			const schema = new Schema({
				name: 'S',
				fields: {
					a: {types: 'string?', defaultValue: 'x', rules: [], message: 'm'},
					b: {types: 'object?', fields: {c: 'string'}},
					d: {types: 'object?', values: 'int'},
					e: {types: 'array?', items: ['int']},
					f: {types: 'object?', discriminator: 'k', variants: {g: {fields: {h: 'string'}}}}
				}
			});

			expect(schema.verify({}).ok).toBe(true);
		});

		it(`should throw when a field has an unsupported type`, () => {
			expect(() => mkSchema([{name: 'a', types: ['strnig']}])).toThrow(
				`field 'a' has unsupported type 'strnig'`
			);
		});

		it(`should throw for removed type aliases and nested arrays`, () => {
			for (const type of [
				'BigInt',
				'float',
				'double',
				'datetime',
				'json',
				'serialized',
				'none',
				'int[][]'
			]) {
				expect(() => mkSchema([{name: 'a', types: [type]}])).toThrow(
					`field 'a' has unsupported type`
				);
			}
		});

		it(`should throw when a field type can't be parsed`, () => {
			expect(() => mkSchema([{name: 'a', types: ['?']}])).toThrow(`field 'a' has an invalid type '?'`);
		});

		it(`should not change the caller's types array`, () => {
			const types = ['string'];
			mkSchema([{name: 'a', types: types}]);

			expect(types).toStrictEqual(['string']);
		});

		it(`should register custom verifiers provided in init`, () => {
			const even = (value: unknown): Result<any> => {
				return typeof value === 'number' && value % 2 === 0
					? resultOk(value)
					: resultFail('not_even');
			};
			const init: Init = {custom: {verifiers: {even: even}}};
			const fields: Field[] = [{name: 'a', types: ['even']}];

			const pass = run(fields, {a: 4}, init);
			const fail = run(fields, {a: 3}, init);

			expect(pass.errorCode).toBe(EMPTY_STRING);
			expect(pass.data).toStrictEqual({a: 4});
			expect(fail.errorCode).toBe('not_even');
		});
	});

	describe('verify', () => {
		it(`should fail with code instead of throwing when data is undefined`, () => {
			const result = mkSchema([{name: 'a', types: ['string']}]).verify(undefined);

			expect(result.errorCode).toBe(schemaError('missing_schema_data', 'S'));
			expect(result.ok).toBe(false);
		});

		it(`should not read inherited object members as field values`, () => {
			const result = run([{name: 'toString', types: ['string', 'undefined']}], {});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({});
		});

		it(`should read inherited object member names when data defines them`, () => {
			const result = run([{name: 'toString', types: ['string']}], {toString: 'x'});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});

		it(`should read getters defined by a data object's class`, () => {
			class Data {
				public get a(): string {
					return 'x';
				}
			}

			const result = run([{name: 'a', types: ['string']}], new Data());

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: 'x'});
		});

		it(`should fail when data is a built-in object type`, () => {
			const result = run([{name: 'a', types: ['string', 'undefined']}], new Date());

			expect(result.errorCode).toBe(schemaError('data_not_schema_data_object', 'S'));
		});

		it(`should report the child schema error when a union includes a child schema`, () => {
			const child = mkSchema([{name: 'n', types: ['number']}], {name: 'Child'});
			const result = run(
				[{name: 'a', types: ['string', 'child']}],
				{a: {n: 'x'}},
				{custom: {schemas: {child: child}}}
			);

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:string', 'S.a.n'));
		});
	});

	describe('Strict option', () => {
		const fields: Field[] = [{name: 'a', types: ['string']}];

		it(`should fail on unknown input keys by default`, () => {
			const result = run(fields, {a: 'x', zzz: 1});

			expect(result.errorCode).toBe(schemaError('unknown_field', 'S.zzz'));
			expect(result.ok).toBe(false);
		});

		it(`should ignore unknown input keys and leave them out of the output when strict is false`, () => {
			const result = run(fields, {a: 'x', zzz: 1}, {strict: false});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: 'x'});
		});

		it(`should fail on unknown input keys when strict`, () => {
			const result = run(fields, {a: 'x', zzz: 1}, {strict: true});

			expect(result.errorCode).toBe(schemaError('unknown_field', 'S.zzz'));
			expect(result.ok).toBe(false);
		});

		it(`should succeed when strict and all input keys are schema fields`, () => {
			const result = run(fields, {a: 'x'}, {strict: true});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
		});
	});

	describe('Default values', () => {
		it(`should use the default value when an optional field is absent`, () => {
			const result = run([{name: 'a', types: ['string', 'undefined'], defaultValue: 'd'}], {});

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: 'd'});
		});

		it(`should use the input value when present`, () => {
			const result = run([{name: 'a', types: ['string?'], defaultValue: 'd'}], {a: 'x'});

			expect(result.data).toStrictEqual({a: 'x'});
		});

		it(`should fail when the default value doesn't match the field types`, () => {
			const result = run([{name: 'a', types: ['string?'], defaultValue: 5}], {});

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:number', 'S.a'));
		});

		it.each([
			['a type', 'string'],
			['a union', 'string | null'],
			['a list', ['string', 'null']],
			['an array type', 'string[]']
		])(`should throw for a default value on a required field with %s`, (_name, types) => {
			expect(() => new Schema({name: 'S', fields: {a: {types, defaultValue: 'd'}} as any})).toThrow(
				`Schema 'S' field 'a' has a default value but isn't optional`
			);
		});

		it(`should throw for a default value on a required nested field`, () => {
			const fields = {a: {types: 'object', fields: {b: {types: 'int', defaultValue: 1}}}};

			expect(() => new Schema({name: 'S', fields: fields as any})).toThrow(
				`Schema 'S.a' field 'b' has a default value but isn't optional`
			);
		});

		it.each([
			['a ? type', 'string?'],
			['a ? member of a union', 'int | string?'],
			['undefined', ['string', 'undefined']],
			['an optional array type', 'string | int[]?']
		])(`should accept a default value on a field with %s`, (_name, types) => {
			const schema = new Schema({name: 'S', fields: {a: {types, defaultValue: 'd'}} as any});

			expect(schema.verify({}).data).toStrictEqual({a: 'd'});
		});

		it(`should ignore a default value of undefined on a required field`, () => {
			const result = run([{name: 'a', types: ['string'], defaultValue: undefined}], {});

			expect(result.errorCode).toBe(schemaError('missing_field_value', 'S.a'));
		});
	});

	describe('Rules', () => {
		it(`should skip rules when an accepted value is null`, () => {
			const value = new Ruleset<any>().value();
			const result = run(
				[{name: 'a', types: ['string', 'null'], rules: [value.has.length.greaterThan(3)]}],
				{a: null}
			);

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({a: null});
		});

		it(`should still apply rules to non-null values of a nullable field`, () => {
			const value = new Ruleset<any>().value();
			const result = run(
				[{name: 'a', types: ['string', 'null'], rules: [value.has.length.greaterThan(3)]}],
				{a: 'x'}
			);

			expect(result.ok).toBe(false);
		});
	});

	describe('Flags', () => {
		it(`should fail on an empty schema only when failOnEmptySchema is set`, () => {
			const unset = run([], {a: 1}, {strict: false}, {failOnEmptyInputObject: true});
			const set = run([], {a: 1}, undefined, {failOnEmptySchema: true});

			expect(unset.ok).toBe(true);
			expect(set.errorCode).toBe(schemaError('empty_schema_object', 'S'));
		});

		it(`should apply failOnEmptyInputObject to child schema objects`, () => {
			const child = mkSchema([{name: 'n', types: ['number?']}], {name: 'Child'});
			const fields: Field[] = [{name: 'a', types: ['child']}];
			const init: Init = {custom: {schemas: {child: child}}};

			const unset = run(fields, {a: {}}, init);
			const set = run(fields, {a: {}}, init, {failOnEmptyInputObject: true});

			expect(unset.ok).toBe(true);
			expect(set.errorCode).toBe(schemaError('empty_input_object', 'S.a'));
		});

		it(`should not apply field count flags to child schema objects`, () => {
			const child = mkSchema([{name: 'n', types: ['number']}], {name: 'Child'});
			const result = run(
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

	describe('transform', () => {
		it(`should return the transform's output as data`, () => {
			const result = run(
				[{name: 'a', types: ['string']}],
				{a: 'x'},
				{transform: (data) => data.a.toUpperCase()}
			);

			expect(result.ok).toBe(true);
			expect(result.data).toBe('X');
		});

		it(`should fail with the schema path when the transform throws`, () => {
			const log = mockLog();
			const result = run(
				[{name: 'a', types: ['string']}],
				{a: 'x'},
				{
					log: log,
					transform: () => {
						throw new Error('boom');
					}
				}
			);

			expect(result.errorCode).toBe(schemaError('exception', 'S', 'transform'));
			expect(log.error).toHaveBeenCalledWith(`Schema 'S' exception in transform: boom`);
		});

		it(`should use a child schema's transform for nested values`, () => {
			const child = mkSchema([{name: 'n', types: ['number']}], {
				name: 'Child',
				transform: (data) => data.n * 2
			});
			const result = run(
				[{name: 'a', types: ['child']}],
				{a: {n: 2}},
				{custom: {schemas: {child: child}}}
			);

			expect(result.data).toStrictEqual({a: 4});
		});
	});

	describe('Large inputs', () => {
		// Without a limit, every error is returned. Lists of errors this long once exceeded the
		// call stack when merged, so the whole
		// result was one `exception` error.
		const count = 200000;

		it(`should return every error for an array with ${count} invalid items`, () => {
			const schema = new Schema({name: 'S', maxErrors: 0, fields: {tags: 'string[]'}});
			const result = schema.verify({tags: Array.from({length: count}, () => 5)});
			const errors = result.ok ? [] : result.errors;

			expect(result.ok).toBe(false);
			expect(errors.length).toBe(count);
			expect(errors[count - 1].path).toStrictEqual(['tags', count - 1]);
			expect(result.errorCode).toBe(
				schemaError('field_does_not_support_value_type:number', 'S.tags.[0]')
			);
		});

		it(`should return every error for ${count} invalid nested objects`, () => {
			const schema = new Schema({
				name: 'S',
				maxErrors: 0,
				fields: {items: {types: 'object[]', fields: {label: 'string'}}}
			});
			const result = schema.verify({items: Array.from({length: count}, () => ({label: 5}))});
			const errors = result.ok ? [] : result.errors;

			expect(errors.length).toBe(count);
			expect(errors[count - 1].path).toStrictEqual(['items', count - 1, 'label']);
		});

		it(`should return every error for a record with ${count} invalid values`, () => {
			const schema = new Schema({
				name: 'S',
				maxErrors: 0,
				fields: {scores: {types: 'object', values: 'int'}}
			});
			const scores = Object.fromEntries(Array.from({length: count}, (_item, i) => [`k${i}`, 'x']));
			const result = schema.verify({scores});
			const errors = result.ok ? [] : result.errors;

			expect(errors.length).toBe(count);
		});

		it(`should return every issue through Standard Schema`, () => {
			const schema = new Schema({name: 'S', maxErrors: 0, fields: {tags: 'string[]'}});
			const result = schema['~standard'].validate({tags: Array.from({length: count}, () => 5)});

			expect('issues' in result && result.issues?.length).toBe(count);
		});
	});
});
