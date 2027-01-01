import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function errorsOf(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

describe('Object variants', () => {
	const value = new Ruleset<string>().value();
	const saved = new Schema({
		name: 'Saved',
		fields: {token: 'string'},
		transform: (data) => ({token: data.token, masked: true})
	});
	const schema = new Schema({
		name: 'Order',
		strict: false,
		fields: {
			payment: {
				types: 'object',
				discriminator: 'kind',
				variants: {
					card: {
						fields: {
							number: {types: 'string', rules: [value.matches.pattern(/^\d{16}$/)]},
							cvc: 'string'
						}
					},
					bank: {fields: {iban: 'string', region: 'region?'}},
					saved: {schema: saved}
				}
			},
			refunds: {
				types: 'object[]?',
				discriminator: 'type',
				variants: {full: {fields: {}}, partial: {fields: {amount: 'uint'}}}
			},
			backup: {types: ['object', 'null'], discriminator: 'kind', variants: {cash: {fields: {}}}}
		},
		custom: {enums: {region: ['eu', 'us']}}
	});
	const card = {kind: 'card', number: '4111111111111111', cvc: '123'};

	it(`should verify the variant the discriminator picks, with the discriminator first in output`, () => {
		expect(
			schema.verify({
				payment: {cvc: '123', kind: 'card', number: '4111111111111111', x: 1},
				backup: null
			}).data
		).toStrictEqual({
			payment: card,
			backup: null
		});
		expect(
			schema.verify({payment: {kind: 'bank', iban: 'DE1', region: 'eu'}, backup: {kind: 'cash'}}).data
		).toStrictEqual({
			payment: {kind: 'bank', iban: 'DE1', region: 'eu'},
			backup: {kind: 'cash'}
		});
	});

	it(`should report only the picked variant's errors, with full paths`, () => {
		const result = schema.verify({payment: {kind: 'card', number: '1', iban: 'DE1'}, backup: null});

		expect(errorsOf(result)).toEqual([
			['Must match the pattern /^\\d{16}$/', ['payment', 'number']],
			['Required', ['payment', 'cvc']]
		]);
		expect(
			errorsOf(schema.verify({payment: {kind: 'bank', iban: 5, region: 'asia'}, backup: null}))
		).toEqual([
			['Expected a string, received an integer', ['payment', 'iban']],
			["Expected one of 'eu', 'us'", ['payment', 'region']]
		]);
	});

	it(`should fail a missing discriminator`, () => {
		const result = schema.verify({payment: {number: '4111111111111111', cvc: '1'}, backup: null});

		expect(errorsOf(result)).toEqual([['Required', ['payment', 'kind']]]);
		expect(result.errorCode).toBe(schemaError('missing_field_value', 'Order.payment.kind'));
	});

	it(`should fail a discriminator that names no variant`, () => {
		const result = schema.verify({payment: {kind: 'cash'}, backup: null});

		expect(errorsOf(result)).toEqual([["Expected one of 'card', 'bank', 'saved'", ['payment', 'kind']]]);
		expect(result.errorCode).toBe(schemaError('value_not_in_variants:kind', 'Order.payment.kind'));
		expect(errorsOf(schema.verify({payment: {kind: 5}, backup: null}))).toEqual([
			["Expected one of 'card', 'bank', 'saved', received an integer", ['payment', 'kind']]
		]);
		expect(schema.verify({payment: {kind: '__proto__'}, backup: null}).ok).toBe(false);
		expect(schema.verify({payment: {kind: 'toString'}, backup: null}).ok).toBe(false);
	});

	it(`should not read an inherited discriminator`, () => {
		const payment = Object.create({kind: 'bank'}) as Record<string, unknown>;
		payment.iban = 'DE1';

		expect(errorsOf(schema.verify({payment: payment, backup: null}))).toEqual([
			['Required', ['payment', 'kind']]
		]);
	});

	it(`should use a schema variant and its transform`, () => {
		expect(schema.verify({payment: {kind: 'saved', token: 't'}, backup: null}).data).toStrictEqual({
			payment: {kind: 'saved', token: 't', masked: true},
			backup: null
		});
		expect(errorsOf(schema.verify({payment: {kind: 'saved'}, backup: null}))).toEqual([
			['Required', ['payment', 'token']]
		]);
	});

	it(`should verify each item of an array of variants`, () => {
		const result = schema.verify({
			payment: card,
			backup: null,
			refunds: [{type: 'full'}, {type: 'partial', amount: -1}, {type: 'other'}]
		});

		expect(errorsOf(result)).toEqual([
			['Expected a whole number, 0 or greater, received a negative integer', ['refunds', 1, 'amount']],
			["Expected one of 'full', 'partial'", ['refunds', 2, 'type']]
		]);
	});

	it(`should fail values that aren't plain objects`, () => {
		expect(errorsOf(schema.verify({payment: 'card', backup: null}))).toEqual([
			['Expected an object, received a string', ['payment']]
		]);
		expect(errorsOf(schema.verify({payment: card, backup: []}))).toEqual([
			['Expected an object or null, received an array', ['backup']]
		]);
	});

	it(`should not see the discriminator as an unknown key in strict schemas`, () => {
		const strict = new Schema({
			name: 'S',
			strict: true,
			fields: {p: {types: 'object', discriminator: 'kind', variants: {a: {fields: {x: 'int'}}}}}
		});

		expect(strict.verify({p: {kind: 'a', x: 1}}).ok).toBe(true);
		expect(errorsOf(strict.verify({p: {kind: 'a', x: 1, y: 2}}))).toEqual([
			['Unknown field', ['p', 'y']]
		]);
	});

	it(`should have variant paths in Standard Schema issues`, () => {
		expect(
			schema['~standard'].validate({payment: {kind: 'card', number: '4111111111111111'}, backup: null})
		).toStrictEqual({
			issues: [{message: 'Required', path: ['payment', 'cvc']}]
		});
	});

	describe('construction', () => {
		const child = new Schema({name: 'C', fields: {}});
		const withKind = new Schema({name: 'K', fields: {kind: 'string'}});
		const cases: [string, unknown, string][] = [
			[
				'variants without an object type',
				{types: 'string', discriminator: 'k', variants: {a: {fields: {}}}},
				`has variants but no 'object' type`
			],
			[
				'variants without a discriminator',
				{types: 'object', variants: {a: {fields: {}}}},
				`has variants but no discriminator`
			],
			[
				'an empty discriminator',
				{types: 'object', discriminator: '', variants: {a: {fields: {}}}},
				`has variants but no discriminator`
			],
			[
				'a discriminator without variants',
				{types: 'object', discriminator: 'k'},
				`has a discriminator but no variants`
			],
			[
				'variants that are not an object',
				{types: 'object', discriminator: 'k', variants: []},
				`variants must be an object keyed by discriminator value`
			],
			[
				'no variants',
				{types: 'object', discriminator: 'k', variants: {}},
				`variants must be an object keyed by discriminator value`
			],
			[
				'a variant without fields or a schema',
				{types: 'object', discriminator: 'k', variants: {a: {}}},
				`variant 'a' must have fields or a schema`
			],
			[
				'a variant with fields and a schema',
				{types: 'object', discriminator: 'k', variants: {a: {fields: {}, schema: child}}},
				`variant 'a' must have fields or a schema`
			],
			[
				'a variant schema that is not a schema',
				{types: 'object', discriminator: 'k', variants: {a: {schema: {}}}},
				`variant 'a' schema is not a schema`
			],
			[
				'a variant field named like the discriminator',
				{types: 'object', discriminator: 'k', variants: {a: {fields: {k: 'string'}}}},
				`variant 'a' has a field named 'k'`
			],
			[
				'a variant schema with the discriminator field',
				{types: 'object', discriminator: 'kind', variants: {a: {schema: withKind}}},
				`variant 'a' has a field named 'kind'`
			],
			[
				'an invalid variant field',
				{types: 'object', discriminator: 'k', variants: {a: {fields: {b: 'strnig'}}}},
				`Schema 'P.a.a' field 'b' has unsupported type`
			],
			[
				'variants and fields',
				{types: 'object', discriminator: 'k', variants: {a: {fields: {}}}, fields: {}},
				`has both fields and variants`
			]
		];

		it.each(cases)(`should throw for %s`, (_name, spec, message) => {
			expect(() => new Schema<any, any, any>({name: 'P', fields: {a: spec}})).toThrow(message);
		});
	});
});
