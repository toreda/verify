import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function errorsOf(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

describe('Records', () => {
	const value = new Ruleset<string>().value();
	const schema = new Schema({
		name: 'Game',
		fields: {
			scores: {types: 'object', values: 'uint'},
			labels: {types: 'object?', values: ['string', 'null']},
			roles: {types: 'object?', values: 'role'},
			players: {
				types: 'object?',
				values: {types: 'object', fields: {name: 'string', tags: 'string[]?'}}
			},
			codes: {
				types: 'object?',
				values: {types: 'string', rules: [value.has.length.equalTo(3)], message: 'Use 3 letters'}
			},
			notes: {types: 'object?', values: 'string?'},
			groups: {types: 'object?', values: {types: 'object', values: 'int'}}
		},
		custom: {enums: {role: ['admin', 'member']}}
	});

	it(`should verify every value and return a new object`, () => {
		const input = {scores: {alice: 3, bob: 0}};
		const result = schema.verify(input);

		expect(result.data).toStrictEqual({scores: {alice: 3, bob: 0}});
		expect(result.data?.scores).not.toBe(input.scores);
	});

	it(`should accept an empty record`, () => {
		expect(schema.verify({scores: {}}).data).toStrictEqual({scores: {}});
	});

	it(`should report each failing value with its key in the path`, () => {
		const result = schema.verify({scores: {alice: -1, bob: 2, carol: 'x'}});

		expect(errorsOf(result)).toEqual([
			['Expected a whole number, 0 or greater, received a negative integer', ['scores', 'alice']],
			['Expected a whole number, 0 or greater, received a string', ['scores', 'carol']]
		]);
		expect(result.errorCode).toBe(
			schemaError('field_does_not_support_value_type:number', 'Game.scores.alice')
		);
	});

	it(`should stop at the first failing value when allErrors is false`, () => {
		const result = schema.verify({scores: {alice: -1, carol: 'x'}}, {allErrors: false});

		expect(errorsOf(result).map(([, path]) => path)).toEqual([['scores', 'alice']]);
	});

	it(`should check values against unions, enums, nested objects, and records`, () => {
		const ok = schema.verify({
			scores: {},
			labels: {a: 'x', b: null},
			roles: {u1: 'admin'},
			players: {p1: {name: 'Ann', tags: ['x']}},
			groups: {g: {a: 1}}
		});
		expect(ok.ok).toBe(true);

		const bad = schema.verify({
			scores: {},
			labels: {a: 1},
			roles: {u1: 'guest'},
			players: {p1: {name: 5}},
			groups: {g: {a: 'x'}}
		});
		expect(errorsOf(bad)).toEqual([
			['Expected a string or null, received an integer', ['labels', 'a']],
			["Expected one of 'admin', 'member'", ['roles', 'u1']],
			['Expected a string, received an integer', ['players', 'p1', 'name']],
			['Expected an integer, received a string', ['groups', 'g', 'a']]
		]);
	});

	it(`should apply value rules and the value message to each value`, () => {
		expect(errorsOf(schema.verify({scores: {}, codes: {a: 'abc', b: 'ab', c: 5}}))).toEqual([
			['Use 3 letters', ['codes', 'b']],
			['Use 3 letters', ['codes', 'c']]
		]);
	});

	it(`should fail undefined values unless the value spec accepts them, and leave them out`, () => {
		expect(errorsOf(schema.verify({scores: {a: undefined}}))).toEqual([['Required', ['scores', 'a']]]);
		expect(schema.verify({scores: {}, notes: {a: undefined, b: 'x'}}).data).toStrictEqual({
			scores: {},
			notes: {b: 'x'}
		});
	});

	it(`should fail values that aren't plain objects`, () => {
		for (const [scores, message] of [
			[[1, 2], 'Expected an object, received an array'],
			[new Map(), 'Expected an object, received a Map'],
			[5, 'Expected an object, received an integer']
		] as const) {
			expect(errorsOf(schema.verify({scores: scores}))).toEqual([[message, ['scores']]]);
		}
	});

	it(`should keep a __proto__ key as an own property`, () => {
		const input = JSON.parse('{"scores": {"__proto__": 1, "a": 2}}') as unknown;
		const result = schema.verify(input);

		expect(Object.getPrototypeOf(result.data?.scores)).toBe(Object.prototype);
		expect(Object.keys(result.data?.scores ?? {})).toEqual(['__proto__', 'a']);
		expect(errorsOf(schema.verify(JSON.parse('{"scores": {"__proto__": -1}}')))).toEqual([
			['Expected a whole number, 0 or greater, received a negative integer', ['scores', '__proto__']]
		]);
	});

	it(`should only check own enumerable keys`, () => {
		const scores = Object.create({inherited: 'x'}) as Record<string, unknown>;
		scores.a = 1;
		Object.defineProperty(scores, 'hidden', {value: 'x', enumerable: false});

		expect(schema.verify({scores: scores}).data).toStrictEqual({scores: {a: 1}});
	});

	it(`should have record paths in Standard Schema issues`, () => {
		expect(schema['~standard'].validate({scores: {a: 'x'}})).toStrictEqual({
			issues: [
				{message: 'Expected a whole number, 0 or greater, received a string', path: ['scores', 'a']}
			]
		});
	});

	describe('construction', () => {
		const child = new Schema({name: 'C', fields: {}});
		const cases: [string, unknown, string][] = [
			[
				'values without an object type',
				{types: 'string', values: 'int'},
				`has values but no 'object' type`
			],
			['values and fields', {types: 'object', fields: {}, values: 'int'}, `has both fields and values`],
			[
				'values and a schema',
				{types: 'object', schema: child, values: 'int'},
				`has both a schema and values`
			],
			[
				'fields, a schema, and values',
				{types: 'object', fields: {}, schema: child, values: 'int'},
				`has fields, a schema, and values`
			],
			[
				'an unsupported value type',
				{types: 'object', values: 'strnig'},
				`field 'a' values has unsupported type`
			],
			['a value spec without types', {types: 'object', values: {}}, `field 'a' values has no types`],
			[
				'a value spec with a default value',
				{types: 'object', values: {types: 'int?', defaultValue: 1}},
				`field 'a' values can't have a default value`
			]
		];

		it.each(cases)(`should throw for %s`, (_name, spec, message) => {
			expect(() => new Schema<any, any, any>({name: 'P', fields: {a: spec}})).toThrow(message);
		});
	});
});
