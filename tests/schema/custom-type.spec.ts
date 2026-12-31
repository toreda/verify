import {Ruleset} from '../../src/ruleset';
import {resultFail, resultOk} from '../../src/result';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function errorsOf(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

describe('Custom types', () => {
	const value = new Ruleset<string>().value();
	const schema = new Schema({
		name: 'Contact',
		fields: {
			mobile: 'phone',
			backup: ['phone', 'null'],
			others: 'phone[]?',
			port: 'port?',
			zip: 'zip?'
		},
		custom: {
			types: {
				phone: {base: 'string', rules: [value.matches.pattern(/^\+?[0-9]{7,15}$/)]},
				port: {base: 'uint', rules: [new Ruleset<number>().value().is.lessThanOrEqualTo(65535)]},
				zip: {
					base: 'string',
					verify: (v: unknown) =>
						String(v).length === 5 ? resultOk(String(v).toUpperCase()) : resultFail('bad_zip')
				}
			}
		}
	});
	const base = {mobile: '+15551234567', backup: null};

	it(`should pass values that match the base type and pass the rules`, () => {
		expect(schema.verify({...base, others: ['5551234567'], port: 8080}).data).toStrictEqual({
			mobile: '+15551234567',
			backup: null,
			others: ['5551234567'],
			port: 8080
		});
	});

	it(`should fail values of another type with the custom type in the message`, () => {
		const result = schema.verify({...base, mobile: 5551234567});

		expect(errorsOf(result)).toEqual([['Expected a valid phone, received an integer', ['mobile']]]);
		expect(result.errorCode).toBe(
			schemaError('field_does_not_support_value_type:number', 'Contact.mobile')
		);
	});

	it(`should fail base values that don't pass the rules, without the value in the code`, () => {
		const result = schema.verify({...base, mobile: 'call me'});

		expect(errorsOf(result)).toEqual([['Invalid phone', ['mobile']]]);
		expect(result.errorCode).toBe(
			schemaError(
				'custom_type_rules_fail:phone:[phone matches pattern /^\\+?[0-9]{7,15}$/]',
				'Contact.mobile'
			)
		);
		expect(result.errorCode).not.toContain('call me');
	});

	it(`should check the base type before the rules`, () => {
		expect(errorsOf(schema.verify({...base, port: -1}))).toEqual([
			['Expected a valid port, received a negative integer', ['port']]
		]);
		expect(errorsOf(schema.verify({...base, port: 70000}))).toEqual([['Invalid port', ['port']]]);
	});

	it(`should check each array item`, () => {
		expect(errorsOf(schema.verify({...base, others: ['5551234567', 'x', 5]}))).toEqual([
			['Invalid phone', ['others', 1]],
			['Expected a valid phone, received an integer', ['others', 2]]
		]);
	});

	it(`should use verify's data, and its error code`, () => {
		expect(schema.verify({...base, zip: 'ab1cd'}).data?.zip).toBe('AB1CD');

		const result = schema.verify({...base, zip: 'abc'});
		expect(errorsOf(result)).toEqual([['Invalid zip', ['zip']]]);
		expect(result.errorCode).toBe('bad_zip');
	});

	it(`should not call verify when the base type or rules fail`, () => {
		const verify = jest.fn(() => resultOk('x'));
		const s = new Schema({
			name: 'V',
			fields: {a: 'code'},
			custom: {types: {code: {base: 'string', rules: [value.has.length.equalTo(3)], verify: verify}}}
		});

		s.verify({a: 5});
		s.verify({a: 'abcd'});
		expect(verify).not.toHaveBeenCalled();
		expect(s.verify({a: 'abc'}).data).toStrictEqual({a: 'x'});
	});

	it(`should say values could not be verified when verify throws or returns a promise`, () => {
		const s = new Schema<any, any, any>({
			name: 'T',
			fields: {a: 'x', b: 'y'},
			custom: {
				types: {
					x: {
						base: 'string',
						verify: () => {
							throw new Error('boom');
						}
					},
					y: {base: 'string', verify: async () => resultOk('y')}
				}
			}
		});

		expect(errorsOf(s.verify({a: 'a', b: 'b'}))).toEqual([
			['Could not be verified', ['a']],
			['Could not be verified', ['b']]
		]);
	});

	it(`should use a field message in place of the custom type's messages`, () => {
		const s = new Schema({
			name: 'M',
			fields: {a: {types: 'phone', message: 'Enter a phone number'}},
			custom: {types: {phone: {base: 'string', rules: [value.matches.pattern(/^[0-9]+$/)]}}}
		});

		expect(errorsOf(s.verify({a: 'x'}))).toEqual([['Enter a phone number', ['a']]]);
	});

	describe('registration', () => {
		const cases: [string, unknown, string][] = [
			[
				'a type that is not an object',
				{types: {c: 'string'}},
				`custom type 'c' is not a type definition`
			],
			['a missing base', {types: {c: {}}}, `custom type 'c' base must be a built-in type name`],
			[
				'a custom base',
				{types: {c: {base: 'phone'}}},
				`custom type 'c' base must be a built-in type name`
			],
			[
				'rules that are not a list',
				{types: {c: {base: 'string', rules: 'x'}}},
				`custom type 'c' rules must be a list`
			],
			[
				'verify that is not a function',
				{types: {c: {base: 'string', verify: 1}}},
				`custom type 'c' verify is not a function`
			],
			[
				'a built-in name',
				{types: {url: {base: 'string'}}},
				`custom type 'url' has the name of a built-in type`
			],
			[
				'a name used by an enum',
				{enums: {c: ['a']}, types: {c: {base: 'string'}}},
				`custom type 'c' is registered more than once`
			]
		];

		it.each(cases)(`should throw for %s`, (_name, custom, message) => {
			expect(() => new Schema<any, any, any>({name: 'S', fields: {}, custom: custom as any})).toThrow(
				message
			);
		});
	});
});
