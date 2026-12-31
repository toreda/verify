import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function errorsOf(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

describe('Tuples', () => {
	const value = new Ruleset<string>().value();
	const schema = new Schema({
		name: 'Map',
		fields: {
			point: {types: 'array', items: ['number', 'number']},
			range: {types: 'array?', items: ['int', ['int', 'null']]},
			entry: {types: 'array?', items: ['string', 'int?', 'boolean?']},
			path: {types: 'array[]?', items: ['number', 'number']},
			pin: {
				types: 'array?',
				items: [
					{types: 'object', fields: {label: 'string'}},
					{
						types: 'string',
						rules: [value.matches.pattern(/^#[0-9a-f]{6}$/)],
						message: 'Use a hex color'
					},
					'kind'
				]
			},
			nullable: {types: ['array', 'null'], items: ['string']}
		},
		custom: {enums: {kind: ['home', 'work']}}
	});
	const base = {point: [1, 2], nullable: null};

	it(`should verify each item and return a new array`, () => {
		const input = {...base, range: [1, null]};
		const result = schema.verify(input);

		expect(result.data).toStrictEqual({point: [1, 2], range: [1, null], nullable: null});
		expect(result.data?.point).not.toBe(input.point);
	});

	it(`should report each failing item with its index in the path`, () => {
		const result = schema.verify({...base, point: ['x', NaN]});

		expect(errorsOf(result)).toEqual([
			['Expected a number, received a string', ['point', 0]],
			['Expected a number, received NaN', ['point', 1]]
		]);
		expect(result.errorCode).toBe(
			schemaError('field_does_not_support_value_type:string', 'Map.point.[0]')
		);
	});

	it(`should fail missing required items`, () => {
		expect(errorsOf(schema.verify({...base, point: [1]}))).toEqual([['Required', ['point', 1]]]);
		expect(errorsOf(schema.verify({...base, point: []}))).toEqual([
			['Required', ['point', 0]],
			['Required', ['point', 1]]
		]);
	});

	it(`should accept arrays without trailing optional items, and keep their length`, () => {
		expect(schema.verify({...base, entry: ['a']}).data?.entry).toStrictEqual(['a']);
		expect(schema.verify({...base, entry: ['a', 1]}).data?.entry).toStrictEqual(['a', 1]);
		expect(schema.verify({...base, entry: ['a', undefined, true]}).data?.entry).toStrictEqual([
			'a',
			undefined,
			true
		]);
	});

	it(`should fail arrays with more items than the tuple`, () => {
		const result = schema.verify({...base, point: [1, 2, 3]});

		expect(errorsOf(result)).toEqual([['Expected at most 2 items, received 3', ['point']]]);
		expect(result.errorCode).toBe(schemaError('tuple_item_count_3_exceeds_max_2', 'Map.point'));
	});

	it(`should verify each tuple in an array of tuples`, () => {
		expect(
			schema.verify({
				...base,
				path: [
					[0, 0],
					[1, 1]
				]
			}).ok
		).toBe(true);
		expect(errorsOf(schema.verify({...base, path: [[0, 0], [1, 'x'], [2]]}))).toEqual([
			['Expected a number, received a string', ['path', 1, 1]],
			['Required', ['path', 2, 1]]
		]);
	});

	it(`should check items against nested objects, rules, messages, and enums`, () => {
		expect(schema.verify({...base, pin: [{label: 'x'}, '#00ff00', 'home']}).ok).toBe(true);
		expect(errorsOf(schema.verify({...base, pin: [{label: 5}, 'green', 'gym']}))).toEqual([
			['Expected a string, received an integer', ['pin', 0, 'label']],
			['Use a hex color', ['pin', 1]],
			["Expected one of 'home', 'work'", ['pin', 2]]
		]);
	});

	it(`should fail values that aren't arrays`, () => {
		expect(errorsOf(schema.verify({...base, point: {0: 1, 1: 2}}))).toEqual([
			['Expected an array, received an object', ['point']]
		]);
		expect(errorsOf(schema.verify({...base, nullable: 'x'}))).toEqual([
			['Expected an array or null, received a string', ['nullable']]
		]);
	});

	it(`should treat holes in sparse arrays as undefined`, () => {
		expect(errorsOf(schema.verify({...base, point: [1, ,]}))).toEqual([['Required', ['point', 1]]]);
	});

	it(`should stop at the first failing item when allErrors is false`, () => {
		expect(errorsOf(schema.verify({...base, point: ['x', 'y']}, {allErrors: false}))).toEqual([
			['Expected a number, received a string', ['point', 0]]
		]);
	});

	it(`should have item paths in Standard Schema issues`, () => {
		expect(schema['~standard'].validate({...base, point: [1, 'x']})).toStrictEqual({
			issues: [{message: 'Expected a number, received a string', path: ['point', 1]}]
		});
	});

	it(`should check an array as a tuple when its items don't match the field's item types`, () => {
		const mixed = new Schema({
			name: 'X',
			fields: {a: {types: ['string[]', 'array'], items: ['int', 'int']}}
		});

		expect(mixed.verify({a: ['x', 'y', 'z']}).ok).toBe(true);
		expect(mixed.verify({a: [1, 2]}).data).toStrictEqual({a: [1, 2]});
		expect(mixed.verify({a: [1, 'x']}).ok).toBe(false);
	});

	describe('construction', () => {
		const cases: [string, unknown, string][] = [
			[
				'items without an array type',
				{types: 'object', items: ['int']},
				`has items but no 'array' type`
			],
			[
				'items that are not a list',
				{types: 'array', items: 'int'},
				`items must be a list of item specs`
			],
			['an empty list of items', {types: 'array', items: []}, `items must be a list of item specs`],
			[
				'an unsupported item type',
				{types: 'array', items: ['int', 'strnig']},
				`field 'a' item 1 has unsupported type`
			],
			[
				'an item with a default value',
				{types: 'array', items: [{types: 'int?', defaultValue: 1}]},
				`field 'a' item 0 can't have a default value`
			],
			[
				'a required item after an optional one',
				{types: 'array', items: ['int?', 'int']},
				`field 'a' item 1 is required after an optional item`
			]
		];

		it.each(cases)(`should throw for %s`, (_name, spec, message) => {
			expect(() => new Schema<any, any, any>({name: 'P', fields: {a: spec}})).toThrow(message);
		});
	});
});
