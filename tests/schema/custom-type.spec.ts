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
				'an unknown base',
				{types: {c: {base: 'phone'}}},
				`custom type 'c' has base 'phone', which isn't a built-in type name or a custom type in types`
			],
			[
				'an enum base',
				{enums: {e: ['a']}, types: {c: {base: 'e'}}},
				`custom type 'c' has base 'e', which isn't`
			],
			['a base on itself', {types: {c: {base: 'c'}}}, `custom type 'c' has a cycle of bases: c -> c`],
			[
				'a cycle of bases',
				{types: {a: {base: 'b'}, b: {base: 'c'}, c: {base: 'a'}}},
				`custom type 'a' has a cycle of bases: a -> b -> c -> a`
			],
			['an empty base', {types: {c: {base: ''}}}, `custom type 'c' base must be a built-in type name`],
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

	describe('built on other custom types', () => {
		const calls: string[] = [];
		const chained = new Schema({
			name: 'C',
			fields: {mobile: 'mobile', us: 'usMobile?', code: 'code?'},
			custom: {
				types: {
					// Registered before its base, which is allowed.
					usMobile: {base: 'mobile', rules: [value.matches.pattern(/^\+1/)]},
					mobile: {base: 'phone', rules: [value.matches.pattern(/^\+?1?7/)]},
					phone: {base: 'string', rules: [value.matches.pattern(/^\+?[0-9]{7,15}$/)]},
					trimmed: {
						base: 'string',
						verify: (v: unknown) => {
							calls.push('trimmed');
							return resultOk(String(v).trim());
						}
					},
					code: {
						base: 'trimmed',
						rules: [value.has.length.equalTo(3)],
						verify: (v: unknown) => {
							calls.push('code');
							return resultOk(String(v).toUpperCase());
						}
					}
				}
			}
		});

		it(`should pass values that pass every type in the chain`, () => {
			expect(chained.verify({mobile: '7123456', us: '+17123456'}).ok).toBe(true);
		});

		it(`should check the base type's rules first, and use the field's type in messages`, () => {
			const result = chained.verify({mobile: 'x'});

			expect(errorsOf(result)).toEqual([['Invalid mobile', ['mobile']]]);
			expect(result.errorCode).toContain('custom_type_rules_fail:phone:');
		});

		it(`should check the type's own rules after its base passes`, () => {
			const result = chained.verify({mobile: '5551234'});

			expect(errorsOf(result)).toEqual([['Invalid mobile', ['mobile']]]);
			expect(result.errorCode).toContain('custom_type_rules_fail:mobile:');
			expect(errorsOf(chained.verify({mobile: '7123456', us: '7123456'}))).toEqual([
				['Invalid usMobile', ['us']]
			]);
		});

		it(`should fail values of another type with the field's type in the message`, () => {
			expect(errorsOf(chained.verify({mobile: 5}))).toEqual([
				['Expected a valid mobile, received an integer', ['mobile']]
			]);
		});

		it(`should pass the base's verified output to the type's rules and verify`, () => {
			calls.length = 0;
			expect(chained.verify({mobile: '7123456', code: '  abc  '}).data?.code).toBe('ABC');
			expect(calls).toEqual(['trimmed', 'code']);
			expect(errorsOf(chained.verify({mobile: '7123456', code: ' ab '}))).toEqual([
				['Invalid code', ['code']]
			]);
		});
	});
});
