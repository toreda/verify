import Ajv from 'ajv';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import {resultOk, Ruleset, Schema, type JsonSchemaTarget} from '../../src';

const v = new Ruleset().value();
type RuleBlock = Parameters<Ruleset['add']>[0];

/**
 * Each rule is checked with Ajv against values of every JSON type. The JSON Schema must accept
 * every value `verify` accepts. Rules marked exact must also reject every value `verify` rejects.
 * Values avoid characters outside the BMP, which JSON Schema counts as one character and
 * JavaScript as two: see the test for them.
 */
const rules: [name: string, rule: () => RuleBlock, exact: boolean][] = [
	['greaterThan', () => v.is.greaterThan(2), true],
	['not greaterThan', () => v.is.not.greaterThan(2), true],
	['greaterThanOrEqualTo', () => v.is.greaterThanOrEqualTo(2), true],
	['lessThan', () => v.is.lessThan(2), true],
	['not lessThanOrEqualTo', () => v.is.not.lessThanOrEqualTo(2), true],
	['between', () => v.is.between(1, 5), true],
	['not between', () => v.is.not.between(1, 5), true],
	['lessThan Infinity', () => v.is.lessThan(Infinity), true],
	['greaterThan Infinity', () => v.is.greaterThan(Infinity), true],
	['lessThan -Infinity', () => v.is.lessThan(-Infinity), true],
	['length greaterThan Infinity', () => v.has.length.greaterThan(Infinity), true],
	['not greaterThan Infinity', () => v.is.not.greaterThan(Infinity), true],
	['equalTo string', () => v.is.equalTo('a'), true],
	['equalTo number', () => v.is.equalTo(2), true],
	['not equalTo number', () => v.is.not.equalTo(2), true],
	['equalTo array', () => v.is.equalTo([1, 2]), true],
	['equalTo object', () => v.is.equalTo({a: 1}), true],
	['not equalTo object', () => v.is.not.equalTo({a: 1}), true],
	['oneOf', () => v.is.oneOf(['a', 2, true, null, {a: 1}]), true],
	['not oneOf', () => v.is.not.oneOf(['a', 2]), true],
	// Validators divide to check `multipleOf`, which rounds for numbers like 1e21.
	['divisibleBy', () => v.is.divisibleBy(3), false],
	['not divisibleBy', () => v.is.not.divisibleBy(-3), false],
	['even', () => v.is.even(), true],
	['odd', () => v.is.odd(), true],
	['not odd', () => v.is.not.odd(), true],
	['int', () => v.is.an.int(), true],
	['not int', () => v.is.not.an.int(), true],
	['uint', () => v.is.a.uint(), true],
	['positiveInt', () => v.is.a.positiveInt(), true],
	['not negativeInt', () => v.is.not.a.negativeInt(), true],
	['NaN', () => v.is.NaN(), true],
	['not NaN', () => v.is.not.NaN(), true],
	['length lessThan', () => v.has.length.lessThan(3), true],
	['length greaterThan', () => v.has.length.greaterThan(1), true],
	['not length greaterThan', () => v.has.not.length.greaterThan(1), true],
	['length between fractions', () => v.has.length.between(0.5, 2.5), true],
	['length equalTo', () => v.has.length.equalTo(2), true],
	['not length equalTo', () => v.has.not.length.equalTo(2), true],
	['length equalTo fraction', () => v.has.length.equalTo(1.5), true],
	['length lessThan 0', () => v.has.length.lessThan(0), true],
	['empty', () => v.is.empty(), true],
	['not empty', () => v.is.not.empty(), true],
	['truthy', () => v.is.truthy(), true],
	['not truthy', () => v.is.not.truthy(), true],
	['iterable', () => v.is.iterable(), true],
	['not iterable', () => v.is.not.iterable(), true],
	['array', () => v.is.an.array(), true],
	['pattern u', () => v.matches.pattern(/^a.c$/u), true],
	['not pattern u', () => v.matches.not.pattern(/^a/u), true],
	['pattern g', () => v.matches.pattern(/b/gu), true],
	['pattern without u', () => v.matches.pattern(/^a/), false],
	['not pattern without u', () => v.matches.not.pattern(/^a/), false],
	['pattern i', () => v.matches.pattern(/^A/i), false],
	['pattern invalid with u', () => v.matches.pattern(/a\-/), false],
	['email', () => v.is.an.email(), false],
	['not email', () => v.is.not.an.email(), false],
	['uuid', () => v.is.a.uuid(), false],
	['isoDate', () => v.is.an.isoDate(), false],
	['contains oneOf', () => v.contains.oneOf([1, 'a']), true],
	['not contains oneOf', () => v.contains.not.oneOf([1, 'a']), true],
	['contains oneOf object', () => v.contains.oneOf([{a: 1}]), true],
	['contains allOf', () => v.contains.allOf([1, 2]), true],
	['contains allOf empty', () => v.contains.allOf([]), true],
	['contains allOf object', () => v.contains.allOf([1, {a: 1}]), true],
	['contains noneOf', () => v.contains.noneOf([1]), true],
	['not contains noneOf', () => v.contains.not.noneOf([1]), true],
	['contains atLeast', () => v.contains.atLeast(2), true],
	['contains atMost', () => v.contains.atMost(1), true],
	['contains atLeast Infinity', () => v.contains.atLeast(Infinity), true],
	['not contains exactly', () => v.contains.not.exactly(1), true],
	['haveProperty', () => v.must.haveProperty('a'), false],
	['not haveProperty', () => v.must.not.haveProperty('a'), false],
	['satisfy', () => v.must.satisfy((value) => value !== 'a'), false],
	['and', () => v.is.greaterThan(0).and.is.lessThan(5), true],
	['and not', () => v.is.greaterThan(0).and.is.not.equalTo(3), true],
	['or', () => v.is.greaterThan(5).or.is.equalTo('a'), true],
	['or and', () => v.is.lessThan(0).or.is.greaterThan(1).and.is.lessThan(3), true],
	['or with satisfy', () => v.is.greaterThan(5).or.must.satisfy(() => false), false],
	['invalid arguments', () => v.is.not.greaterThan(NaN), true]
];

const values: unknown[] = [
	'',
	' ',
	'a',
	'ab',
	'abc',
	'A',
	'xbx',
	'a@b.co',
	'2027-01-01',
	'123e4567-e89b-42d3-a456-426614174000',
	0,
	-1,
	1,
	2,
	2.5,
	3,
	5,
	6,
	-0.5,
	1e21,
	true,
	false,
	null,
	[],
	[1],
	[1, 2],
	['a'],
	[1, 2, 3],
	[[1]],
	{},
	{a: 1},
	{length: 2},
	{length: 'x'}
];

const validators: Record<JsonSchemaTarget, () => Ajv> = {
	// `strictTypes` and `strictRequired` flag valid schemas, like `required` without `properties`.
	'draft-2020-12': () =>
		new Ajv2020({strict: true, strictTypes: false, strictRequired: false, allErrors: true}),
	'draft-07': () => new Ajv({strict: true, strictTypes: false, strictRequired: false, allErrors: true})
};

describe.each(Object.keys(validators) as JsonSchemaTarget[])(
	'Schema toJsonSchema rules with Ajv, %s',
	(target) => {
		const ajv = validators[target]();
		addFormats(ajv);

		it.each(rules)(`should accept every value verify accepts: %s`, (_name, rule, exact) => {
			const schema = new Schema({
				name: 'S',
				fields: {value: {types: 'string | number | boolean | array | object | null', rules: [rule()]}}
			});
			const json = schema.toJsonSchema({target: target});
			expect(json.ok).toBe(true);

			const validate = ajv.compile(json.data!);
			const wrong: string[] = [];
			for (const value of values) {
				const verified = schema.verify({value: value}).ok;
				const valid = validate({value: value});
				if (verified !== valid && (verified || exact)) {
					wrong.push(`${JSON.stringify(value)}: verify ${verified}, JSON Schema ${valid}`);
				}
			}

			expect(wrong).toStrictEqual([]);
		});
	}
);

describe('Schema toJsonSchema rules', () => {
	function properties(fields: ConstructorParameters<typeof Schema>[0]['fields'], flags?: object): unknown {
		const result = new Schema({name: 'S', fields: fields} as never).toJsonSchema(flags);
		expect(result.ok).toBe(true);
		return result.data?.properties;
	}

	it(`should describe number rules with number keywords`, () => {
		expect(
			properties({
				a: {types: 'number', rules: [v.is.greaterThan(0).and.is.lessThanOrEqualTo(10)]},
				b: {types: 'int', rules: [v.is.not.greaterThan(5)]},
				c: {types: 'uint', rules: [v.is.greaterThanOrEqualTo(3)]},
				d: {types: 'number', rules: [v.is.between(1, 2)]},
				e: {types: 'number', rules: [v.is.equalTo(4)]},
				f: {types: 'number', rules: [v.is.divisibleBy(0.5)]},
				g: {types: 'int', rules: [v.is.odd()]},
				h: {types: 'int', rules: [v.is.divisibleBy(1)]},
				i: {types: 'number', rules: [v.is.an.int().and.is.a.positiveInt()]}
			})
		).toStrictEqual({
			a: {type: 'number', exclusiveMinimum: 0, maximum: 10},
			b: {type: 'integer', maximum: 5},
			c: {type: 'integer', minimum: 3},
			d: {type: 'number', exclusiveMinimum: 1, exclusiveMaximum: 2},
			e: {type: 'number', const: 4},
			f: {type: 'number', multipleOf: 0.5},
			g: {type: 'integer', not: {multipleOf: 2}},
			h: {type: 'integer'},
			i: {type: 'integer', minimum: 1}
		});
	});

	it(`should describe length rules as string or array lengths`, () => {
		expect(
			properties({
				name: {types: 'string', rules: [v.has.length.greaterThan(1).and.has.length.lessThan(10)]},
				code: {types: 'string', rules: [v.has.length.equalTo(3)]},
				list: {types: 'array', rules: [v.has.not.length.greaterThan(4)]},
				note: {types: 'string', rules: [v.is.not.empty()]}
			})
		).toStrictEqual({
			name: {type: 'string', minLength: 2, maxLength: 9},
			code: {type: 'string', minLength: 3, maxLength: 3},
			list: {type: 'array', maxItems: 4},
			note: {type: 'string', pattern: '\\S'}
		});
	});

	it(`should describe formats, patterns, enums, and collections`, () => {
		expect(
			properties({
				email: {types: 'string', rules: [v.is.an.email()]},
				slug: {types: 'string', rules: [v.matches.pattern(/^[a-z-]+$/)]},
				size: {types: 'string', rules: [v.is.oneOf(['s', 'm', 'l'])]},
				tags: {types: 'array', rules: [v.contains.oneOf(['a']).and.contains.atMost(3)]},
				meta: {types: 'object', rules: [v.must.haveProperty('id')]}
			})
		).toStrictEqual({
			email: {type: 'string', format: 'email'},
			slug: {type: 'string', pattern: '^[a-z-]+$'},
			size: {type: 'string', enum: ['s', 'm', 'l']},
			tags: {type: 'array', contains: {const: 'a'}, maxItems: 3},
			meta: {type: 'object', required: ['id']}
		});
	});

	it(`should describe or as anyOf`, () => {
		expect(
			properties({a: {types: 'number', rules: [v.is.lessThan(0).or.is.greaterThan(10)]}})
		).toStrictEqual({a: {type: 'number', anyOf: [{exclusiveMaximum: 0}, {exclusiveMinimum: 10}]}});
	});

	it(`should leave out types no value of passes the rules`, () => {
		expect(
			properties({
				a: {types: 'string | int', rules: [v.is.greaterThan(2)]},
				b: {types: 'string | int', rules: [v.has.length.lessThan(3)]},
				c: {types: 'int', rules: [v.has.length.lessThan(3)]},
				d: {types: 'string[]', rules: [v.is.greaterThan(2)]}
			})
		).toStrictEqual({
			a: {type: 'integer', exclusiveMinimum: 2},
			b: {type: 'string', maxLength: 2},
			c: {not: {}},
			d: {type: 'array', items: {not: {}}}
		});
	});

	it(`should not add rules to null, which rules don't check`, () => {
		expect(properties({a: {types: 'string | null', rules: [v.has.length.lessThan(3)]}})).toStrictEqual({
			a: {anyOf: [{type: 'string', maxLength: 2}, {type: 'null'}]}
		});
	});

	it(`should keep the enum values that pass the rules`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {
				size: {types: 'size', rules: [v.matches.not.pattern(/l/)]},
				count: {types: 'count', rules: [v.is.greaterThan(5)]}
			},
			custom: {enums: {size: ['s', 'm', 'l', 'xl'], count: [1, 10]}}
		});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			size: {enum: ['s', 'm']},
			count: {enum: [10]}
		});
	});

	it(`should accept any value for matchers it can't describe`, () => {
		expect(
			properties({
				a: {types: 'string', rules: [v.must.satisfy((value) => value !== '')]},
				b: {types: 'string', rules: [v.is.not.an.email()]},
				c: {types: 'string', rules: [v.matches.pattern(/^a/i).and.has.length.lessThan(4)]},
				d: {types: 'number', rules: [v.is.greaterThan(5).or.must.satisfy(() => true)]}
			})
		).toStrictEqual({
			a: {type: 'string'},
			b: {type: 'string'},
			c: {type: 'string', maxLength: 3},
			d: {type: 'number'}
		});
	});

	it(`should fail for matchers it can't describe with flag rules: 'strict'`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {
				a: {types: 'int', rules: [v.is.greaterThan(0)]},
				b: {types: 'string', rules: [v.is.not.an.email()]}
			}
		});
		const result = schema.toJsonSchema({rules: 'strict'});

		expect(result.ok).toBe(false);
		expect(result.errorCode).toBe('schemas:S.b|json_schema_unsupported:rule:email');
		expect(() =>
			schema['~standard'].jsonSchema.input({target: 'draft-07', libraryOptions: {rules: 'strict'}})
		).toThrow('json_schema_unsupported:rule:email');
		expect(schema['~standard'].jsonSchema.input({target: 'draft-07'})).toMatchObject({type: 'object'});
	});

	it(`should fail for an unknown rules flag`, () => {
		const schema = new Schema({name: 'S', fields: {a: 'int'}});
		const result = schema.toJsonSchema({rules: 'loose' as 'strict'});

		expect(result.ok).toBe(false);
		expect(result.errorCode).toBe('schemas:S|json_schema_bad_flag:rules');
	});

	it(`should describe array rules on the array and rules on each item`, () => {
		expect(
			properties({
				tags: {
					types: 'string[] | null',
					rules: [v.has.length.greaterThan(0)],
					arrayRules: [v.contains.atLeast(1)]
				}
			})
		).toStrictEqual({
			tags: {
				anyOf: [{type: 'null'}, {type: 'array', items: {type: 'string', minLength: 1}, minItems: 1}]
			}
		});
	});

	it(`should add rules beside $ref, or with allOf for draft-07`, () => {
		const address = new Schema({name: 'Address', strict: false, fields: {zip: 'string'}});
		const schema = new Schema({
			name: 'S',
			fields: {home: {types: 'address', rules: [v.must.haveProperty('unit')]}},
			custom: {schemas: {address}}
		});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			home: {$ref: '#/$defs/Address', required: ['unit']}
		});
		expect(schema.toJsonSchema({target: 'draft-07'}).data?.properties).toStrictEqual({
			home: {allOf: [{$ref: '#/definitions/Address'}, {required: ['unit']}]}
		});
		// Output leaves out unknown keys, which object rules may have checked.
		expect(schema.toJsonSchema({io: 'output'}).data?.properties).toStrictEqual({
			home: {$ref: '#/$defs/Address'}
		});
	});

	it(`should describe custom type rules up to a verify function`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {code: 'code', short: 'short'},
			custom: {
				types: {
					digits: {base: 'string', rules: [v.matches.pattern(/^\d+$/u)]},
					code: {
						base: 'digits',
						rules: [v.has.length.lessThan(9)],
						verify: (value: unknown) => resultOk(`#${String(value)}`)
					},
					short: {base: 'code', rules: [v.has.length.lessThan(4)]}
				}
			}
		});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			code: {type: 'string', pattern: '^\\d+$', maxLength: 8},
			short: {type: 'string', pattern: '^\\d+$', maxLength: 8}
		});
	});

	it(`should count length in UTF-16 units in verify and characters in JSON Schema`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {
				short: {types: 'string?', rules: [v.has.length.lessThan(3)]},
				long: {types: 'string?', rules: [v.has.length.greaterThan(3)]}
			}
		});
		const validate = new Ajv2020().compile(schema.toJsonSchema().data!);

		// Two emoji are 4 UTF-16 units and 2 characters. A maximum length accepts more in JSON
		// Schema, and a minimum length accepts less.
		expect(schema.verify({short: '😀😀'}).ok).toBe(false);
		expect(validate({short: '😀😀'})).toBe(true);
		expect(schema.verify({long: '😀😀'}).ok).toBe(true);
		expect(validate({long: '😀😀'})).toBe(false);
	});
});
