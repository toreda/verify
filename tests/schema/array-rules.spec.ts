import {Ruleset, Schema, type Infer, type SchemaInit} from '../../src/index';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
function assertType<T extends true>(): T | void {}

describe('Schema arrayRules', () => {
	const list = new Ruleset<string[]>().value();
	const text = new Ruleset<string>().value();
	const errors = (result: {ok: boolean; errors?: readonly {path: readonly unknown[]; message: string}[]}) =>
		(result.errors ?? []).map((error) => [error.path, error.message]);

	const schema = new Schema({
		name: 'Post',
		fields: {
			tags: {
				types: 'string[]',
				rules: [text.has.length.lessThanOrEqualTo(3)],
				arrayRules: [list.has.length.greaterThan(0), list.has.length.lessThanOrEqualTo(2)]
			}
		}
	});

	it(`should pass an array that passes its array rules and item rules`, () => {
		const result = schema.verify({tags: ['a', 'b']});

		expect(result.ok).toBe(true);
		expect(result.data).toStrictEqual({tags: ['a', 'b']});
	});

	it(`should infer the same type as without array rules`, () => {
		assertType<Equal<Infer<typeof schema>, {tags: string[]}>>();
	});

	it(`should fail an array that fails an array rule, at the field's path`, () => {
		const result = schema.verify({tags: ['a', 'b', 'c']});

		expect(errors(result)).toStrictEqual([[['tags'], 'Length must be at most 2']]);
		expect(result.errorCode).toBe('schemas:Post.tags|ruleset_fail:[Post.tags.length has <= 2]');
	});

	it(`should fail an empty array that needs items`, () => {
		expect(errors(schema.verify({tags: []}))).toStrictEqual([
			[['tags'], 'Length must be greater than 0']
		]);
	});

	it(`should check rules for each item and array rules for the array`, () => {
		expect(errors(schema.verify({tags: ['abcd', 'b']}))).toStrictEqual([
			[['tags', 0], 'Length must be at most 3']
		]);
	});

	it(`should not check the items of an array that fails its array rules`, () => {
		let calls = 0;
		const counted = new Schema({
			name: 'S',
			fields: {items: {types: 'counted[]', arrayRules: [list.has.length.lessThanOrEqualTo(2)]}},
			custom: {
				verifiers: {
					counted: (value: unknown) => {
						calls++;
						return {ok: true, data: value, errorCode: ''} as const;
					}
				}
			}
		});

		expect(errors(counted.verify({items: Array.from({length: 1000}, () => 5)}))).toStrictEqual([
			[['items'], 'Length must be at most 2']
		]);
		expect(calls).toBe(0);
		expect(counted.verify({items: [1, 2]}).ok).toBe(true);
		expect(calls).toBe(2);
	});

	it(`should not include the array in error codes`, () => {
		const result = schema.verify({tags: ['secret-1', 'secret-2', 'secret-3']});

		expect(JSON.stringify(result)).not.toContain('secret');
	});

	it(`should support contains matchers`, () => {
		const roles = new Schema({
			name: 'S',
			fields: {roles: {types: 'string[]', arrayRules: [list.contains.oneOf(['admin'])]}}
		});

		expect(roles.verify({roles: ['user', 'admin']}).ok).toBe(true);
		expect(roles.verify({roles: ['user']}).ok).toBe(false);
	});

	it(`should skip array rules for absent, null, and non-array values`, () => {
		const mixed = new Schema({
			name: 'S',
			fields: {
				tags: {types: 'string[]? | string | null', arrayRules: [list.has.length.lessThan(2)]}
			}
		});

		expect(mixed.verify({}).ok).toBe(true);
		expect(mixed.verify({tags: null}).ok).toBe(true);
		expect(mixed.verify({tags: 'abcdef'}).ok).toBe(true);
		expect(mixed.verify({tags: ['a']}).ok).toBe(true);
		expect(mixed.verify({tags: ['a', 'b']}).ok).toBe(false);
	});

	it(`should check array rules for the default value`, () => {
		const withDefault = new Schema({
			name: 'S',
			fields: {
				tags: {
					types: 'string[]?',
					defaultValue: ['a', 'b'],
					arrayRules: [list.has.length.lessThan(2)]
				}
			}
		});

		expect(errors(withDefault.verify({}))).toStrictEqual([[['tags'], 'Length must be less than 2']]);
	});

	it(`should use the field's message`, () => {
		const custom = new Schema({
			name: 'S',
			fields: {
				tags: {types: 'string[]', arrayRules: [list.has.length.lessThan(2)], message: 'Pick one tag'}
			}
		});

		expect(errors(custom.verify({tags: ['a', 'b']}))).toStrictEqual([[['tags'], 'Pick one tag']]);
	});

	it(`should work in nested fields, record values, and tuple items`, () => {
		const nested = new Schema({
			name: 'S',
			fields: {
				inner: {
					types: 'object?',
					fields: {tags: {types: 'string[]', arrayRules: [list.has.length.lessThan(2)]}}
				},
				groups: {
					types: 'object?',
					values: {types: 'string[]', arrayRules: [list.has.length.lessThan(2)]}
				},
				pair: {
					types: 'array?',
					items: [{types: 'string[]', arrayRules: [list.has.length.lessThan(2)]}]
				}
			}
		});

		expect(errors(nested.verify({inner: {tags: ['a', 'b']}}))[0][0]).toStrictEqual(['inner', 'tags']);
		expect(errors(nested.verify({groups: {x: ['a'], y: ['a', 'b']}}))[0][0]).toStrictEqual([
			'groups',
			'y'
		]);
		expect(errors(nested.verify({pair: [['a', 'b']]}))[0][0]).toStrictEqual(['pair', 0]);
		expect(nested.verify({inner: {tags: ['a']}, groups: {x: ['a']}, pair: [['a']]}).ok).toBe(true);
	});

	it(`should count toward errors with other fields`, () => {
		const two = new Schema({
			name: 'S',
			fields: {a: 'string', tags: {types: 'string[]', arrayRules: [list.has.length.lessThan(2)]}}
		});

		expect(errors(two.verify({a: 5, tags: ['a', 'b']})).length).toBe(2);
	});

	it(`should report through Standard Schema`, () => {
		expect(schema['~standard'].validate({tags: ['a', 'b', 'c']})).toStrictEqual({
			issues: [{message: 'Length must be at most 2', path: ['tags']}]
		});
	});

	describe('construction', () => {
		it.each([
			['a type that is not an array', 'string'],
			['the array type', 'array'],
			['a union without an array type', 'string | null']
		])(`should throw for array rules on %s`, (_name, types) => {
			const init = {name: 'S', fields: {a: {types, arrayRules: [list.has.length.lessThan(2)]}}};

			expect(() => new Schema(init as SchemaInit)).toThrow(
				`Schema 'S' field 'a' has arrayRules but no array type, like 'string[]'.`
			);
		});

		it(`should be a compile error for a field without an array type`, () => {
			const bad = (): unknown =>
				new Schema({
					name: 'S',
					// @ts-expect-error - arrayRules need an array type.
					fields: {a: {types: 'string', arrayRules: [list.has.length.lessThan(2)]}}
				});
			const whole = (): unknown =>
				new Schema({
					name: 'S',
					// @ts-expect-error - 'array' values are checked by rules.
					fields: {a: {types: 'array', arrayRules: [list.has.length.lessThan(2)]}}
				});

			expect(bad).toThrow(`has arrayRules but no array type`);
			expect(whole).toThrow(`has arrayRules but no array type`);
		});

		it(`should accept array rules with optional and union array types`, () => {
			const rules = [list.has.length.lessThan(2)];
			const ok = new Schema({
				name: 'S',
				fields: {
					a: {types: 'string[]?', arrayRules: rules},
					b: {types: 'string | int[]?', arrayRules: rules},
					c: {types: ['null', 'string[]', 'undefined'], arrayRules: rules}
				}
			});

			expect(ok.verify({}).ok).toBe(true);
			expect(ok.verify({a: ['x', 'y']}).ok).toBe(false);
			expect(ok.verify({b: [1, 2]}).ok).toBe(false);
			expect(ok.verify({c: ['x', 'y']}).ok).toBe(false);
		});

		it(`should point other libraries' option names to arrayRules`, () => {
			expect(
				() => new Schema({name: 'S', fields: {a: {types: 'string[]', maxItems: 2}}} as SchemaInit)
			).toThrow(`unknown option 'maxItems'. Use 'arrayRules'`);
		});
	});
});
