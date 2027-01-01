import {Ruleset, Schema} from '../../src/index';

describe('Schema maxErrors', () => {
	const bad = (count: number): number[] => Array.from({length: count}, () => 5);
	const paths = (result: {
		ok: boolean;
		errors?: readonly {path: readonly (string | number)[]}[];
	}): unknown[] => (result.errors ?? []).map((error) => error.path);

	it(`should stop at 1000 errors by default`, () => {
		const schema = new Schema({name: 'S', fields: {tags: 'string[]'}});
		const result = schema.verify({tags: bad(5000)});

		expect(schema.maxErrors).toBe(1000);
		expect(paths(schema.verify({tags: bad(1000)})).length).toBe(1000);
		expect(paths(result).length).toBe(1000);
		expect(result.ok ? null : result.truncated).toBe(true);
	});

	it(`should have no limit when it's 0`, () => {
		const schema = new Schema({name: 'S', maxErrors: 0, fields: {tags: 'string[]'}});
		const result = schema.verify({tags: bad(5000)});

		expect(schema.maxErrors).toBe(0);
		expect(paths(result).length).toBe(5000);
		expect(result.ok ? null : result.truncated).toBe(false);
	});

	it(`should stop at the schema's limit and keep the first errors`, () => {
		const schema = new Schema({name: 'S', maxErrors: 3, fields: {tags: 'string[]'}});
		const result = schema.verify({tags: bad(500)});

		expect(result.ok).toBe(false);
		expect(paths(result)).toStrictEqual([
			['tags', 0],
			['tags', 1],
			['tags', 2]
		]);
		expect(result.errorCode).toBe('schemas:S.tags.[0]|field_does_not_support_value_type:number');
	});

	it(`should return every error when there are fewer than the limit`, () => {
		const schema = new Schema({name: 'S', maxErrors: 10, fields: {tags: 'string[]'}});

		expect(paths(schema.verify({tags: bad(4)})).length).toBe(4);
		expect(schema.verify({tags: ['a']}).ok).toBe(true);
	});

	it(`should stop checking values once the limit is reached`, () => {
		let calls = 0;
		const schema = new Schema({
			name: 'S',
			maxErrors: 2,
			fields: {items: 'counted[]'},
			custom: {
				verifiers: {
					counted: () => {
						calls++;
						return {ok: false, data: null, errorCode: 'nope'} as const;
					}
				}
			}
		});

		expect(paths(schema.verify({items: bad(1000)})).length).toBe(2);
		// One value past the limit is checked, to know whether errors were left out.
		expect(calls).toBe(3);
	});

	it(`should let the verify flag override the schema's limit`, () => {
		const schema = new Schema({name: 'S', maxErrors: 3, fields: {tags: 'string[]'}});

		expect(paths(schema.verify({tags: bad(50)}, {maxErrors: 7})).length).toBe(7);
		expect(paths(schema.verify({tags: bad(50)}, {maxErrors: 0})).length).toBe(50);
	});

	it.each([-1, 1.5, NaN, Infinity, '3', null])(`should use the default for limit %p`, (value) => {
		const schema = new Schema({name: 'S', maxErrors: value as never, fields: {tags: 'string[]'}});
		const flagged = new Schema({name: 'S', maxErrors: 3, fields: {tags: 'string[]'}});

		expect(schema.maxErrors).toBe(1000);
		expect(paths(schema.verify({tags: bad(1200)})).length).toBe(1000);
		expect(paths(flagged.verify({tags: bad(20)}, {maxErrors: value as never})).length).toBe(3);
	});

	it(`should count errors across fields`, () => {
		const schema = new Schema({
			name: 'S',
			maxErrors: 3,
			fields: {a: 'string', b: 'string', c: 'string[]', d: 'string'}
		});

		expect(paths(schema.verify({a: 1, b: 2, c: bad(10), d: 4}))).toStrictEqual([['a'], ['b'], ['c', 0]]);
	});

	it(`should count unknown keys`, () => {
		const schema = new Schema({name: 'S', maxErrors: 2, fields: {a: 'string'}});

		expect(paths(schema.verify({x: 1, y: 2, z: 3, a: 5}))).toStrictEqual([['x'], ['y']]);
	});

	it(`should count errors in nested objects, with the root schema's limit`, () => {
		const child = new Schema({name: 'Child', maxErrors: 1, fields: {a: 'string', b: 'string'}});
		const schema = new Schema({
			name: 'S',
			maxErrors: 3,
			fields: {
				inline: {types: 'object[]', fields: {a: 'string', b: 'string'}},
				named: 'child[]',
				given: {types: 'object[]', schema: child}
			},
			custom: {schemas: {child: child}}
		});
		const rows = Array.from({length: 10}, () => ({a: 1, b: 2}));

		expect(paths(schema.verify({inline: rows, named: [], given: []}))).toStrictEqual([
			['inline', 0, 'a'],
			['inline', 0, 'b'],
			['inline', 1, 'a']
		]);
		expect(paths(schema.verify({inline: [], named: rows, given: []})).length).toBe(3);
		expect(paths(schema.verify({inline: [], named: [], given: rows})).length).toBe(3);
		expect(paths(child.verify({a: 1, b: 2})).length).toBe(1);
	});

	it(`should count errors in self, variants, records, and tuples`, () => {
		const schema = new Schema({
			name: 'S',
			maxErrors: 2,
			fields: {
				kids: 'self[]?',
				label: 'string?',
				pay: {
					types: 'object[]?',
					discriminator: 'kind',
					variants: {card: {fields: {a: 'string', b: 'string', c: 'string'}}}
				},
				scores: {types: 'object?', values: 'int'},
				point: {types: 'array?', items: ['int', 'int', 'int']}
			}
		});

		expect(paths(schema.verify({kids: Array.from({length: 9}, () => ({label: 5}))})).length).toBe(2);
		expect(paths(schema.verify({pay: [{kind: 'card'}, {kind: 'card'}]})).length).toBe(2);
		expect(paths(schema.verify({scores: {a: 'x', b: 'y', c: 'z'}})).length).toBe(2);
		expect(paths(schema.verify({point: ['x', 'y', 'z']})).length).toBe(2);
	});

	it(`should count failed item rules`, () => {
		const value = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'S',
			maxErrors: 2,
			fields: {tags: {types: 'string[]', rules: [value.has.length.lessThan(2)]}}
		});

		expect(paths(schema.verify({tags: ['abc', 'a', 'abcd', 'abcde']}))).toStrictEqual([
			['tags', 0],
			['tags', 2]
		]);
	});

	it(`should stop at the first error when allErrors is false, whatever the limit`, () => {
		const schema = new Schema({name: 'S', allErrors: false, maxErrors: 5, fields: {tags: 'string[]'}});

		expect(paths(schema.verify({tags: bad(20)})).length).toBe(1);
	});

	it(`should limit Standard Schema issues`, () => {
		const schema = new Schema({name: 'S', maxErrors: 4, fields: {tags: 'string[]'}});
		const result = schema['~standard'].validate({tags: bad(100)});

		expect('issues' in result && result.issues?.length).toBe(4);
	});

	it(`should not limit output when verification passes`, () => {
		const schema = new Schema({name: 'S', maxErrors: 1, fields: {tags: 'string[]'}});

		expect(schema.verify({tags: ['a', 'b', 'c']}).data).toStrictEqual({tags: ['a', 'b', 'c']});
	});

	describe('truncated', () => {
		const truncated = (result: {ok: boolean; truncated?: boolean}): unknown => result.truncated;

		it(`should be true when errors were left out`, () => {
			const schema = new Schema({name: 'S', maxErrors: 3, fields: {tags: 'string[]'}});
			const result = schema.verify({tags: bad(4)});

			expect(paths(result).length).toBe(3);
			expect(truncated(result)).toBe(true);
			expect(Object.isFrozen(result)).toBe(true);
		});

		it(`should be false when the input has exactly as many errors as the limit`, () => {
			const schema = new Schema({name: 'S', maxErrors: 3, fields: {tags: 'string[]'}});
			const result = schema.verify({tags: ['a', 1, 2, 3, 'b']});

			expect(paths(result).length).toBe(3);
			expect(truncated(result)).toBe(false);
		});

		it(`should be false when there are fewer errors than the limit, or no limit`, () => {
			const limited = new Schema({name: 'S', maxErrors: 3, fields: {tags: 'string[]'}});
			const unlimited = new Schema({name: 'S', maxErrors: 0, fields: {tags: 'string[]'}});

			expect(truncated(limited.verify({tags: bad(2)}))).toBe(false);
			expect(truncated(unlimited.verify({tags: bad(2000)}))).toBe(false);
		});

		it(`should be false for errors that stop verification at once`, () => {
			const schema = new Schema({name: 'S', maxErrors: 1, fields: {a: 'string'}});

			expect(truncated(schema.verify(null))).toBe(false);
			expect(truncated(schema.verify([]))).toBe(false);
		});

		it(`should be false when allErrors is false`, () => {
			const schema = new Schema({
				name: 'S',
				allErrors: false,
				maxErrors: 1,
				fields: {tags: 'string[]'}
			});

			expect(truncated(schema.verify({tags: bad(5)}))).toBe(false);
		});

		it(`should not be set on results that pass`, () => {
			const schema = new Schema({name: 'S', maxErrors: 1, fields: {a: 'string'}});

			expect('truncated' in schema.verify({a: 'x'})).toBe(false);
		});

		it(`should be true when errors were left out across fields`, () => {
			const schema = new Schema({
				name: 'S',
				maxErrors: 2,
				fields: {a: 'string', b: 'string', c: 'string'}
			});

			expect(truncated(schema.verify({a: 1, b: 2, c: 'x'}))).toBe(false);
			expect(truncated(schema.verify({a: 1, b: 2, c: 3}))).toBe(true);
			expect(truncated(schema.verify({a: 1, b: 2, c: 'x', d: 4}))).toBe(true);
		});

		it(`should be true when a nested object left errors out`, () => {
			const schema = new Schema({
				name: 'S',
				maxErrors: 2,
				fields: {
					rows: {types: 'object[]?', fields: {a: 'string', b: 'string', c: 'string'}},
					scores: {types: 'object?', values: 'int'},
					point: {types: 'array?', items: ['int', 'int', 'int']},
					kids: 'self[]?'
				}
			});

			expect(truncated(schema.verify({rows: [{a: 1, b: 2, c: 'x'}]}))).toBe(false);
			expect(truncated(schema.verify({rows: [{a: 1, b: 2, c: 3}]}))).toBe(true);
			expect(paths(schema.verify({rows: [{a: 1, b: 2, c: 3}]})).length).toBe(2);
			expect(
				truncated(
					schema.verify({
						rows: [
							{a: 1, b: 'x', c: 'x'},
							{a: 1, b: 2, c: 'x'}
						]
					})
				)
			).toBe(true);
			expect(truncated(schema.verify({scores: {a: 'x', b: 'y', c: 'z'}}))).toBe(true);
			expect(truncated(schema.verify({scores: {a: 'x', b: 'y', c: 1}}))).toBe(false);
			expect(truncated(schema.verify({point: ['x', 'y', 'z']}))).toBe(true);
			expect(truncated(schema.verify({kids: [{rows: [{a: 1, b: 2, c: 3}]}]}))).toBe(true);
		});

		it(`should not count errors of a type the value didn't end up using`, () => {
			const card = new Schema({name: 'Card', fields: {a: 'string', b: 'string', c: 'string'}});
			const bank = new Schema({name: 'Bank', strict: false, fields: {iban: 'string'}});
			const schema = new Schema({
				name: 'S',
				maxErrors: 2,
				fields: {pay: ['card', 'bank'], x: 'string'},
				custom: {schemas: {card: card, bank: bank}}
			});
			const result = schema.verify({pay: {iban: 'DE00'}, x: 5});

			expect(paths(result)).toStrictEqual([['x']]);
			expect(truncated(result)).toBe(false);
		});

		it(`should be true when failed item rules were left out`, () => {
			const value = new Ruleset<string>().value();
			const schema = new Schema({
				name: 'S',
				maxErrors: 1,
				fields: {tags: {types: 'string[]', rules: [value.has.length.lessThan(2)]}}
			});

			expect(truncated(schema.verify({tags: ['abc', 'a']}))).toBe(false);
			expect(truncated(schema.verify({tags: ['abc', 'abcd']}))).toBe(true);
		});
	});
});
