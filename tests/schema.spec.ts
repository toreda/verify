import {Ruleset} from '../src/ruleset';
import {resultFail, resultOk} from '../src/result';
import {Schema} from '../src/schema';
import {schemaError} from '../src/schema/error';
import {typeNames} from '../src/type/name';
import {mockLog} from './_util/log';

const EMPTY_STRING = '';

describe('Schema', () => {
	describe('output', () => {
		const schema = new Schema({
			name: 'User',
			fields: {
				id: 'string',
				age: 'uint?',
				email: ['string', 'null'],
				tags: 'string[]',
				role: {types: 'string?', defaultValue: 'member'}
			}
		});

		it(`should return a new plain object with the verified fields`, () => {
			const input = {id: 'u1', age: 30, email: null, tags: ['a'], role: 'admin', extra: true};
			const result = schema.verify(input);

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({id: 'u1', age: 30, email: null, tags: ['a'], role: 'admin'});
			expect(result.data).not.toBe(input);
			expect(result.data?.tags).not.toBe(input.tags);
		});

		it(`should leave out absent optional fields and use default values`, () => {
			const result = schema.verify({id: 'u1', email: 'a@b.c', tags: []});

			expect(result.data).toStrictEqual({id: 'u1', email: 'a@b.c', tags: [], role: 'member'});
			expect(result.data && 'age' in result.data).toBe(false);
		});

		it(`should set path to the failing field`, () => {
			const result = schema.verify({id: 'u1', age: -1, email: null, tags: []});

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(
				schemaError('field_does_not_support_value_type:number', 'User.age')
			);
			expect(result.ok ? null : result.path).toStrictEqual(['age']);
		});

		it(`should set path to the failing array item`, () => {
			const result = schema.verify({id: 'u1', email: null, tags: ['a', 5]});

			expect(result.errorCode).toBe(
				schemaError('field_does_not_support_value_type:number', 'User.tags.[1]')
			);
			expect(result.ok ? null : result.path).toStrictEqual(['tags', 1]);
		});

		it(`should set an empty path when the input itself fails`, () => {
			const result = schema.verify('nope');

			expect(result.errorCode).toBe(schemaError('data_not_schema_data_object', 'User'));
			expect(result.ok ? null : result.path).toStrictEqual([]);
		});

		it(`should define a __proto__ field as an own property`, () => {
			const proto = new Schema({name: 'P', fields: {['__proto__']: 'string'}});
			const result = proto.verify(JSON.parse('{"__proto__": "x"}'));

			expect(result.ok).toBe(true);
			expect(Object.getPrototypeOf(result.data)).toBe(Object.prototype);
			expect(Object.getOwnPropertyDescriptor(result.data, '__proto__')?.value).toBe('x');
		});

		it(`should keep verify bound to the schema`, () => {
			const {verify} = schema;

			expect(verify({id: 'u1', email: null, tags: []}).ok).toBe(true);
		});

		it(`should not need a logger`, () => {
			const throwing = new Schema({
				name: 'T',
				fields: {a: 'string'},
				transform: () => {
					throw new Error('boom');
				}
			});

			expect(throwing.verify({a: 'x'}).errorCode).toBe(schemaError('exception', 'T', 'transform'));
		});
	});

	describe('type names', () => {
		const valid: Record<(typeof typeNames)[number], unknown> = {
			array: [1],
			bigint: BigInt(1),
			boolean: false,
			function: () => 1,
			int: -3,
			iterable: new Set([1]),
			null: null,
			number: 1.5,
			object: {a: 1},
			string: '',
			symbol: Symbol('s'),
			time: {type: 'Time'},
			uint: 0,
			undefined: undefined,
			url: 'https://a.com'
		};
		const invalid: Record<(typeof typeNames)[number], unknown> = {
			array: {length: 0},
			bigint: 1,
			boolean: 0,
			function: {},
			int: 1.5,
			iterable: 5,
			null: 0,
			number: NaN,
			object: [],
			string: 1,
			symbol: 's',
			time: {type: 'time'},
			uint: -1,
			undefined: null,
			url: 'javascript:alert(1)'
		};

		for (const name of typeNames) {
			it(`should accept a valid '${name}' value and reject an invalid one`, () => {
				const schema = new Schema({name: 'S', fields: {a: name}});

				expect(schema.verify({a: valid[name]}).ok).toBe(true);
				expect(schema.verify({a: invalid[name]}).ok).toBe(false);
			});
		}
	});

	describe('nested schemas', () => {
		const address = new Schema({name: 'Address', fields: {zip: 'string', unit: 'int?'}});
		const person = new Schema({
			name: 'Person',
			fields: {home: 'address', others: 'address[]?'},
			custom: {schemas: {address}}
		});

		it(`should verify nested objects into nested output`, () => {
			const result = person.verify({home: {zip: '123', x: 1}, others: [{zip: '1', unit: 2}]});

			expect(result.data).toStrictEqual({home: {zip: '123'}, others: [{zip: '1', unit: 2}]});
		});

		it(`should start nested error codes with the root schema's name and path`, () => {
			const result = person.verify({home: {zip: '123'}, others: [{zip: '1'}, {zip: 5}]});

			expect(result.errorCode).toBe(
				schemaError('field_does_not_support_value_type:number', 'Person.others.[1].zip')
			);
			expect(result.ok ? null : result.path).toStrictEqual(['others', 1, 'zip']);
		});

		it(`should fail when a nested value is not an object`, () => {
			const result = person.verify({home: 'x'});

			expect(result.errorCode).toBe(
				schemaError('value_does_not_contain_schema_data', 'Person.home', 'string')
			);
		});

		it(`should verify three levels deep`, () => {
			const city = new Schema({
				name: 'City',
				fields: {address: 'address'},
				custom: {schemas: {address}}
			});
			const country = new Schema({
				name: 'Country',
				fields: {capital: 'city'},
				custom: {schemas: {city}}
			});
			const result = country.verify({capital: {address: {zip: 9}}});

			expect(result.ok ? null : result.path).toStrictEqual(['capital', 'address', 'zip']);
			expect(country.verify({capital: {address: {zip: '9'}}}).data).toStrictEqual({
				capital: {address: {zip: '9'}}
			});
		});
	});

	describe('custom verifiers', () => {
		function mk(verifier: (value: unknown) => unknown, log = mockLog()): Schema<any, any, any> {
			return new Schema<any, any, any>({
				name: 'S',
				log: log,
				fields: {a: 'c'},
				custom: {verifiers: {c: verifier}}
			});
		}

		it(`should use the verifier's data in output`, () => {
			const schema = new Schema({
				name: 'S',
				fields: {email: 'email', backup: 'email?'},
				custom: {
					verifiers: {
						email: (value: unknown) =>
							typeof value === 'string' && value.includes('@')
								? resultOk(value.toLowerCase())
								: resultFail('bad_email')
					}
				}
			});

			expect(schema.verify({email: 'A@B.C'}).data).toStrictEqual({email: 'a@b.c'});
		});

		it(`should use the verifier's error code, with the path`, () => {
			const result = mk(() => resultFail('bad_value')).verify({a: 1});

			expect(result.errorCode).toBe('bad_value');
			expect(result.ok ? null : result.path).toStrictEqual(['a']);
		});

		it(`should use a default code when the verifier fails without one`, () => {
			expect(mk(() => resultFail('')).verify({a: 1}).errorCode).toBe(
				schemaError('custom_type_verifier_failed:c', 'S.a')
			);
		});

		it(`should fail when the verifier doesn't return a result`, () => {
			expect(mk(() => true).verify({a: 1}).errorCode).toBe(
				schemaError('custom_type_verifier_bad_result:c', 'S.a')
			);
		});

		it(`should fail when the verifier returns a promise`, () => {
			expect(mk(() => Promise.resolve(resultOk(1))).verify({a: 1}).errorCode).toBe(
				schemaError('custom_type_verifier_async:c', 'S.a')
			);
		});

		it(`should fail and log when the verifier throws`, () => {
			const log = mockLog();
			const result = mk(() => {
				throw new Error('boom');
			}, log).verify({a: 1});

			expect(result.errorCode).toBe(schemaError('exception', 'S.a', 'verifier:c'));
			expect(log.error).toHaveBeenCalledWith(`Schema 'S' exception in custom type verifier 'c': boom`);
		});
	});

	describe('custom type registration', () => {
		const child = new Schema({name: 'C', fields: {}});
		const ok = (): ReturnType<typeof resultOk> => resultOk(1);
		const cases: [string, unknown, string][] = [
			[
				'a built-in type name',
				{verifiers: {string: ok}},
				`custom type 'string' has the name of a built-in type`
			],
			['an empty name', {verifiers: {'': ok}}, `has a custom type with an empty name`],
			['a name ending with ?', {verifiers: {'c?': ok}}, `ends with a type operator`],
			['a name ending with []', {schemas: {'c[]': child}}, `ends with a type operator`],
			[
				'a name used twice',
				{schemas: {c: child}, verifiers: {c: ok}},
				`custom type 'c' is registered more than once`
			],
			['a schema that is not a schema', {schemas: {c: {}}}, `custom type 'c' is not a schema`],
			[
				'a verifier that is not a function',
				{verifiers: {c: 5}},
				`custom type 'c' is not a verifier function`
			]
		];

		for (const [label, custom, message] of cases) {
			it(`should throw for ${label}`, () => {
				expect(
					() => new Schema<any, any, any>({name: 'S', fields: {}, custom: custom as any})
				).toThrow(message);
			});
		}
	});

	describe('rules', () => {
		const value = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'S',
			fields: {
				name: {types: ['string', 'null'], rules: [value.has.length.lessThan(4)]},
				tags: {types: 'string[]', rules: [value.is.not.empty()]}
			}
		});

		it(`should pass values that pass the rules`, () => {
			expect(schema.verify({name: 'abc', tags: ['a']}).ok).toBe(true);
		});

		it(`should skip rules for null values the types accept`, () => {
			expect(schema.verify({name: null, tags: []}).ok).toBe(true);
		});

		it(`should fail with the failed matchers and the field path`, () => {
			const result = schema.verify({name: 'abcd', tags: []});

			expect(result.errorCode).toBe(
				schemaError('ruleset_fail:[S.name.length (abcd) has < 4]', 'S.name')
			);
			expect(result.ok ? null : result.path).toStrictEqual(['name']);
		});

		it(`should check array items one at a time`, () => {
			const result = schema.verify({name: 'a', tags: ['a', ' ']});

			expect(result.ok ? null : result.path).toStrictEqual(['tags', 1]);
		});
	});

	describe('Standard Schema', () => {
		const schema = new Schema({name: 'S', fields: {a: 'int', b: 'string[]'}});

		it(`should have version 1 and the vendor name`, () => {
			expect(schema['~standard'].version).toBe(1);
			expect(schema['~standard'].vendor).toBe('@toreda/verify');
		});

		it(`should return the output value when valid`, () => {
			expect(schema['~standard'].validate({a: 1, b: ['x'], c: 3})).toStrictEqual({
				value: {a: 1, b: ['x']}
			});
		});

		it(`should return an issue with the message and path when invalid`, () => {
			expect(schema['~standard'].validate({a: 1, b: ['x', 2]})).toStrictEqual({
				issues: [
					{
						message: schemaError('field_does_not_support_value_type:number', 'S.b.[1]'),
						path: ['b', 1]
					}
				]
			});
		});

		it(`should leave out the path when the input itself is invalid`, () => {
			expect(schema['~standard'].validate(null)).toStrictEqual({
				issues: [{message: schemaError('missing_schema_data', 'S'), path: undefined}]
			});
		});

		it(`should work as a Ruleset too`, () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(0).and.is.lessThan(10));

			expect(ruleset['~standard'].vendor).toBe('@toreda/verify');
			expect(ruleset['~standard'].validate(5)).toStrictEqual({value: 5});
			expect(ruleset['~standard'].validate(50)).toStrictEqual({
				issues: [{message: 'value (50) is < 10'}]
			});
		});
	});
});
