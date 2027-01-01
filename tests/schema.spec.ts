import {timeMake} from '@toreda/time';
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
			strict: false,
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
			date: new Date(0),
			email: 'a@example.com',
			function: () => 1,
			int: -3,
			isodate: '2024-02-29',
			isodatetime: '2024-02-29T10:00:00Z',
			iterable: new Set([1]),
			null: null,
			number: 1.5,
			object: {a: 1},
			string: '',
			symbol: Symbol('s'),
			time: timeMake('s', 1),
			uint: 0,
			undefined: undefined,
			url: 'https://a.com',
			uuid: '123e4567-e89b-12d3-a456-426614174000'
		};
		const invalid: Record<(typeof typeNames)[number], unknown> = {
			array: {length: 0},
			bigint: 1,
			boolean: 0,
			date: new Date('x'),
			email: 'a@',
			function: {},
			int: 1.5,
			isodate: '2023-02-29',
			isodatetime: '2024-02-29T10:00:00',
			iterable: 5,
			null: 0,
			number: NaN,
			object: [],
			string: 1,
			symbol: 's',
			time: {type: 'Time'},
			uint: -1,
			undefined: null,
			url: 'javascript:alert(1)',
			uuid: '123e4567-e89b-12d3-a456-42661417400'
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
			const result = person.verify({home: {zip: '123'}, others: [{zip: '1', unit: 2}]});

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
				fields: {email: 'mailbox', backup: 'mailbox?'},
				custom: {
					verifiers: {
						mailbox: (value: unknown) =>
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

	describe('enums', () => {
		const schema = new Schema({
			name: 'User',
			fields: {
				role: 'role',
				backup: ['role', 'null'],
				roles: 'role[]?',
				level: {types: 'level?', defaultValue: 1},
				flag: {types: 'toggle?', defaultValue: 'yes'}
			},
			custom: {enums: {role: ['admin', 'member'], level: [1, 2, 3], toggle: [true]}}
		});

		it(`should pass listed values`, () => {
			const result = schema.verify({
				role: 'admin',
				backup: null,
				roles: ['member', 'admin'],
				flag: true
			});

			expect(result.data).toStrictEqual({
				role: 'admin',
				backup: null,
				roles: ['member', 'admin'],
				level: 1,
				flag: true
			});
		});

		it(`should fail values that aren't listed, with the enum name and path`, () => {
			const result = schema.verify({role: 'guest', backup: null, flag: true});

			expect(result.errorCode).toBe(schemaError('value_not_in_enum:role', 'User.role'));
			expect(result.ok ? null : result.path).toStrictEqual(['role']);
		});

		it(`should check array items one at a time`, () => {
			const result = schema.verify({
				role: 'admin',
				backup: null,
				roles: ['admin', 'guest'],
				flag: true
			});

			expect(result.errorCode).toBe(schemaError('value_not_in_enum:role', 'User.roles.[1]'));
		});

		it(`should compare values strictly`, () => {
			expect(schema.verify({role: 'Admin', backup: null, flag: true}).ok).toBe(false);
			expect(schema.verify({role: 'admin', backup: null, level: '1', flag: true}).ok).toBe(false);
			expect(schema.verify({role: 'admin', backup: null, flag: 1}).ok).toBe(false);
		});

		it(`should fail null unless the field accepts null`, () => {
			expect(schema.verify({role: null, backup: null, flag: true}).errorCode).toBe(
				schemaError('field_does_not_support_type:null', 'User.role')
			);
		});

		it(`should verify default values against the enum`, () => {
			expect(schema.verify({role: 'admin', backup: null}).errorCode).toBe(
				schemaError('value_not_in_enum:toggle', 'User.flag')
			);
		});

		it(`should apply rules to enum values`, () => {
			const value = new Ruleset<string>().value();
			const ruled = new Schema({
				name: 'S',
				fields: {size: {types: 'size', rules: [value.is.not.equalTo('xl')]}},
				custom: {enums: {size: ['s', 'm', 'xl']}}
			});

			expect(ruled.verify({size: 'm'}).ok).toBe(true);
			expect(ruled.verify({size: 'xl'}).ok).toBe(false);
		});

		it(`should accept bigints and match -0 to 0`, () => {
			const nums = new Schema({
				name: 'N',
				fields: {big: 'big', zero: 'zero'},
				custom: {enums: {big: [1n], zero: [0]}}
			});

			expect(nums.verify({big: 1n, zero: -0}).ok).toBe(true);
			expect(nums.verify({big: 1, zero: 0}).ok).toBe(false);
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
			],
			[
				'an enum name used by a verifier',
				{verifiers: {c: ok}, enums: {c: ['a']}},
				`custom type 'c' is registered more than once`
			],
			['an enum name used by a built-in type', {enums: {int: [1]}}, `has the name of a built-in type`],
			['an enum that is not a list', {enums: {c: 'a'}}, `custom type 'c' is not a list of enum values`],
			['an empty enum', {enums: {c: []}}, `custom type 'c' has no enum values`],
			['an enum with NaN', {enums: {c: [1, NaN]}}, `custom type 'c' has an invalid enum value`],
			['an enum with null', {enums: {c: ['a', null]}}, `custom type 'c' has an invalid enum value`],
			['an enum with an object', {enums: {c: [{}]}}, `custom type 'c' has an invalid enum value`]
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

			expect(result.errorCode).toBe(schemaError('ruleset_fail:[S.name.length has < 4]', 'S.name'));
			expect(result.ok ? null : result.path).toStrictEqual(['name']);
		});

		it(`should check array items one at a time`, () => {
			const result = schema.verify({name: 'a', tags: ['a', ' ']});

			expect(result.ok ? null : result.path).toStrictEqual(['tags', 1]);
		});
	});

	describe('all errors', () => {
		const address = new Schema({name: 'Address', fields: {zip: 'string', unit: 'int?'}});
		const value = new Ruleset<string>().value();
		const mk = (init: {strict?: boolean; allErrors?: boolean} = {}): Schema<any, any, any> =>
			new Schema<any, any, any>({
				name: 'User',
				...init,
				fields: {
					id: 'string',
					age: 'uint?',
					tags: {types: 'string[]', rules: [value.has.length.lessThan(4)]},
					home: 'address?'
				},
				custom: {schemas: {address}}
			});
		const bad = {id: 1, age: -1, tags: ['ok', 2, 'toolong', 3], home: {zip: 5, unit: 'x'}};
		const errorsOf = (result: {errors?: readonly {errorCode: string; path: readonly unknown[]}[]}) =>
			result.errors?.map((error) => [error.errorCode, error.path]);

		it(`should collect every field, item, and nested error, in schema order`, () => {
			const result = mk().verify(bad);

			expect(result.ok).toBe(false);
			expect(errorsOf(result as any)).toEqual([
				[schemaError('field_does_not_support_value_type:number', 'User.id'), ['id']],
				[schemaError('field_does_not_support_value_type:number', 'User.age'), ['age']],
				[schemaError('field_does_not_support_value_type:number', 'User.tags.[1]'), ['tags', 1]],
				[schemaError('field_does_not_support_value_type:number', 'User.tags.[3]'), ['tags', 3]],
				[schemaError('field_does_not_support_value_type:number', 'User.home.zip'), ['home', 'zip']],
				[schemaError('field_does_not_support_value_type:string', 'User.home.unit'), ['home', 'unit']]
			]);
		});

		it(`should set errorCode and path to the first error`, () => {
			const result = mk().verify(bad);

			expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:number', 'User.id'));
			expect(result.ok ? null : result.path).toStrictEqual(['id']);
		});

		it(`should collect rule failures for each array item`, () => {
			const result = mk().verify({id: 'a', tags: ['toolong', 'ok', 'alsolong']});

			expect(errorsOf(result as any)?.map(([, path]) => path)).toEqual([
				['tags', 0],
				['tags', 2]
			]);
		});

		it(`should collect missing fields`, () => {
			const result = mk().verify({});

			expect(errorsOf(result as any)).toEqual([
				[schemaError('missing_field_value', 'User.id'), ['id']],
				[schemaError('missing_field_value', 'User.tags'), ['tags']]
			]);
		});

		it(`should collect unknown keys before field errors when strict`, () => {
			const result = mk({strict: true}).verify({id: 1, tags: [], x: 1, y: 2});

			expect(errorsOf(result as any)?.map(([, path]) => path)).toEqual([['x'], ['y'], ['id']]);
		});

		it(`should stop at once with one error for problems with the input as a whole`, () => {
			for (const input of [null, undefined, 'x', [1], new Date()]) {
				expect((mk().verify(input) as any).errors).toHaveLength(1);
			}

			const counted = mk().verify({id: 1, age: -1}, {minFieldCount: 3});
			expect(errorsOf(counted as any)).toEqual([
				[schemaError('field_count_2_below_min_3', 'User'), []]
			]);
		});

		it(`should stop at the first error with allErrors false`, () => {
			const result = mk({allErrors: false}).verify(bad);

			expect(errorsOf(result as any)).toEqual([
				[schemaError('field_does_not_support_value_type:number', 'User.id'), ['id']]
			]);
		});

		it(`should stop at the first array item and rule failure with allErrors false`, () => {
			const items = mk({allErrors: false}).verify({id: 'a', tags: ['ok', 2, 3]});
			expect((items as any).errors).toHaveLength(1);

			const rules = mk({allErrors: false}).verify({id: 'a', tags: ['toolong', 'alsolong']});
			expect((rules as any).errors).toHaveLength(1);
		});

		it(`should stop at the first unknown key with allErrors false`, () => {
			const result = mk({strict: true, allErrors: false}).verify({id: 1, tags: [], x: 1, y: 2});

			expect(errorsOf(result as any)).toEqual([[schemaError('unknown_field', 'User.x'), ['x']]]);
		});

		it(`should let the verify flag override the schema setting`, () => {
			expect((mk({allErrors: false}).verify(bad, {allErrors: true}) as any).errors).toHaveLength(6);
			expect((mk().verify(bad, {allErrors: false}) as any).errors).toHaveLength(1);
		});

		it(`should use the root schema's setting for nested schemas`, () => {
			const strictChild = new Schema({name: 'C', allErrors: false, fields: {a: 'string', b: 'string'}});
			const root = new Schema({
				name: 'R',
				fields: {c: 'child'},
				custom: {schemas: {child: strictChild}}
			});

			expect(root.verify({c: {a: 1, b: 2}})).toMatchObject({
				errors: [{path: ['c', 'a']}, {path: ['c', 'b']}]
			});
			expect(strictChild.verify({a: 1, b: 2})).toMatchObject({errors: [{path: ['a']}]});
		});

		it(`should not run transform when there are errors`, () => {
			const transform = jest.fn((data: {a: string}) => data);
			const schema = new Schema({name: 'T', fields: {a: 'string', b: 'int'}, transform: transform});

			expect(schema.verify({a: 1, b: 'x'}).ok).toBe(false);
			expect(transform).not.toHaveBeenCalled();
		});

		it(`should freeze errors`, () => {
			const result = mk().verify(bad) as any;

			expect(Object.isFrozen(result.errors)).toBe(true);
			expect(Object.isFrozen(result.errors[0])).toBe(true);
			expect(Object.isFrozen(result.errors[0].path)).toBe(true);
		});

		it(`should have one Standard Schema issue for each error`, () => {
			const result = mk()['~standard'].validate(bad) as any;

			expect(result.issues).toHaveLength(6);
			expect(result.issues[0]).toEqual({
				message: 'Expected a string, received an integer',
				path: ['id']
			});
			expect(result.issues[4].path).toEqual(['home', 'zip']);
		});
	});

	describe('Standard Schema', () => {
		const schema = new Schema({name: 'S', fields: {a: 'int', b: 'string[]'}});

		it(`should have version 1 and the vendor name`, () => {
			expect(schema['~standard'].version).toBe(1);
			expect(schema['~standard'].vendor).toBe('@toreda/verify');
		});

		it(`should return the output value when valid`, () => {
			expect(schema['~standard'].validate({a: 1, b: ['x']})).toStrictEqual({
				value: {a: 1, b: ['x']}
			});
		});

		it(`should return an issue with the message and path when invalid`, () => {
			expect(schema['~standard'].validate({a: 1, b: ['x', 2]})).toStrictEqual({
				issues: [
					{
						message: 'Expected a string, received an integer',
						path: ['b', 1]
					}
				]
			});
		});

		it(`should leave out the path when the input itself is invalid`, () => {
			expect(schema['~standard'].validate(null)).toStrictEqual({
				issues: [{message: 'Expected an object, received null', path: undefined}]
			});
		});

		it(`should work as a Ruleset too`, () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(0).and.is.lessThan(10));

			expect(ruleset['~standard'].vendor).toBe('@toreda/verify');
			expect(ruleset['~standard'].validate(5)).toStrictEqual({value: 5});
			expect(ruleset['~standard'].validate(50)).toStrictEqual({
				issues: [{message: 'Must be less than 10'}]
			});
		});
	});
});
