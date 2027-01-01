import {Ruleset} from '../../src/ruleset';
import {resultFail, resultOk} from '../../src/result';
import {Schema} from '../../src/schema';
import {schemaReceivedLabel} from '../../src/schema/message';

type Errors = {errors?: readonly {message: string; path: readonly unknown[]}[]};

function messages(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

describe('Schema error messages', () => {
	const address = new Schema({name: 'Address', fields: {zip: 'string'}});
	const value = new Ruleset<string>().value();
	const schema = new Schema({
		name: 'User',
		fields: {
			id: 'string',
			age: 'uint?',
			email: ['string', 'null'],
			tags: 'string[]?',
			role: 'role?',
			backup: ['role', 'null', 'int'],
			home: 'address?',
			contact: 'mailbox?',
			slug: {types: 'string?', rules: [value.has.length.lessThan(4).and.matches.pattern(/^[a-z]+$/)]},
			code: {types: 'string?', rules: [value.is.equalTo('a').or.is.equalTo('b')]}
		},
		custom: {
			schemas: {address},
			enums: {role: ['admin', 'member']},
			verifiers: {
				mailbox: (v: unknown) =>
					typeof v === 'string' && v.includes('@') ? resultOk(v) : resultFail('bad_email')
			}
		}
	});
	const base = {id: 'a', email: null, backup: null};

	const cases: [string, Record<string, unknown>, [string, unknown[]][]][] = [
		['a missing field', {email: null, backup: null}, [['Required', ['id']]]],
		['a type mismatch', {...base, id: 5}, [['Expected a string, received an integer', ['id']]]],
		[
			'a negative number for uint',
			{...base, age: -1},
			[['Expected a whole number, 0 or greater, received a negative integer', ['age']]]
		],
		[
			'a decimal number for uint',
			{...base, age: 1.5},
			[['Expected a whole number, 0 or greater, received a decimal number', ['age']]]
		],
		['a union', {...base, email: 5}, [['Expected a string or null, received an integer', ['email']]]],
		[
			'null without null in the types',
			{...base, id: null},
			[['Expected a string, received null', ['id']]]
		],
		[
			'an array for a non-array field',
			{...base, id: ['a']},
			[['Expected a string, received an array', ['id']]]
		],
		[
			'a non-array for an array field',
			{...base, tags: 'a'},
			[['Expected an array, received a string', ['tags']]]
		],
		[
			'an array item',
			{...base, tags: ['a', true]},
			[['Expected a string, received a boolean', ['tags', 1]]]
		],
		[
			'an enum value of the same kind',
			{...base, role: 'guest'},
			[["Expected one of 'admin', 'member'", ['role']]]
		],
		[
			'an enum value of another kind',
			{...base, role: 5},
			[["Expected one of 'admin', 'member', received an integer", ['role']]]
		],
		[
			'an enum with other types',
			{...base, backup: 'guest'},
			[["Expected one of 'admin', 'member', null, or an integer", ['backup']]]
		],
		[
			'a nested schema value that is not an object',
			{...base, home: 'x'},
			[['Expected an object, received a string', ['home']]]
		],
		[
			'a nested field',
			{...base, home: {zip: 5}},
			[['Expected a string, received an integer', ['home', 'zip']]]
		],
		['a custom verifier', {...base, contact: 'x'}, [['Invalid mailbox', ['contact']]]],
		[
			'failed rules',
			{...base, slug: 'ABCDE'},
			[['Length must be less than 4, and must match the pattern /^[a-z]+$/', ['slug']]]
		],
		['failed rules joined by or', {...base, code: 'c'}, [['Must be a, or must be b', ['code']]]]
	];

	it.each(cases)(`should describe %s`, (_name, input, expected) => {
		expect(messages(schema.verify(input))).toEqual(expected);
	});

	it(`should name custom verifiers among a field's types`, () => {
		const mixed = new Schema({
			name: 'M',
			fields: {contact: ['int', 'mailbox']},
			custom: {
				verifiers: {mailbox: (v: unknown) => (v === 'a@b' ? resultOk(v) : resultFail('bad_email'))}
			}
		});

		expect(messages(mixed.verify({contact: true}))).toEqual([
			['Expected an integer or a valid mailbox, received a boolean', ['contact']]
		]);
	});

	it(`should describe problems with the input as a whole`, () => {
		expect(messages(schema.verify(null))).toEqual([['Expected an object, received null', []]]);
		expect(messages(schema.verify(undefined))).toEqual([['Expected an object, received undefined', []]]);
		expect(messages(schema.verify('x'))).toEqual([['Expected an object, received a string', []]]);
		expect(messages(schema.verify([]))).toEqual([['Expected an object, received an array', []]]);
		expect(messages(schema.verify(new Date()))).toEqual([['Expected an object, received a Date', []]]);
		expect(messages(schema.verify({}, {failOnEmptyInputObject: true}))).toEqual([
			['Expected at least one field', []]
		]);
		expect(messages(schema.verify(base, {minFieldCount: 4}))).toEqual([
			['Expected at least 4 fields, received 3', []]
		]);
		expect(messages(schema.verify({...base, x: 1}, {maxFieldCount: 1}))).toEqual([
			['Expected at most 1 key, received 4', []]
		]);
		expect(messages(new Schema({name: 'E', fields: {}}).verify({}, {failOnEmptySchema: true}))).toEqual([
			['Schema has no fields', []]
		]);
	});

	it(`should describe unknown fields`, () => {
		const strict = new Schema({name: 'S', strict: true, fields: {a: 'string'}});

		expect(messages(strict.verify({a: 'x', b: 1}))).toEqual([['Unknown field', ['b']]]);
	});

	it(`should say values could not be verified when caller code fails`, () => {
		const broken = new Schema<any, any, any>({
			name: 'B',
			fields: {a: 'c', b: 'd', c: 'e'},
			custom: {
				verifiers: {
					c: () => {
						throw new Error('boom');
					},
					d: () => true,
					e: async () => resultOk(1)
				}
			},
			transform: () => null
		});

		expect(messages(broken.verify({a: 1, b: 1, c: 1}))).toEqual([
			['Could not be verified', ['a']],
			['Could not be verified', ['b']],
			['Could not be verified', ['c']]
		]);

		const badTransform = new Schema({
			name: 'T',
			fields: {a: 'string'},
			transform: () => {
				throw new Error('boom');
			}
		});
		expect(messages(badTransform.verify({a: 'x'}))).toEqual([['Could not be verified', []]]);
	});

	it(`should never include the value in messages or error codes`, () => {
		const secret = 'hunter2-secret';
		const fields = new Schema({
			name: 'S',
			fields: {
				pin: 'int',
				role: 'role',
				pw: {types: 'string', rules: [value.has.length.greaterThan(50)]}
			},
			custom: {enums: {role: ['a']}}
		});
		const result = fields.verify({pin: secret, role: secret, pw: secret});

		expect(result.ok).toBe(false);
		const errors = result.ok ? [] : result.errors;
		expect(errors).toHaveLength(3);
		for (const error of errors) {
			expect(error.message).not.toContain(secret);
			expect(error.errorCode).not.toContain(secret);
		}
		expect(errors[2].errorCode).toBe('schemas:S.pw|ruleset_fail:[S.pw.length has > 50]');
	});

	describe('field message', () => {
		const custom = new Schema({
			name: 'C',
			fields: {
				email: {types: 'string', message: 'Enter an email address'},
				tags: {types: 'string[]', rules: [value.is.not.empty()], message: 'Tags must be text'},
				home: {types: 'address', message: 'Enter an address'},
				plain: {types: 'string', message: ''}
			},
			custom: {schemas: {address}}
		});

		it(`should replace the messages of the field's own errors`, () => {
			expect(messages(custom.verify({tags: [], home: {zip: 'x'}, plain: 'x'}))).toEqual([
				['Enter an email address', ['email']]
			]);
			expect(messages(custom.verify({email: 5, tags: ['a', 1], home: {zip: 'x'}, plain: 'x'}))).toEqual(
				[
					['Enter an email address', ['email']],
					['Tags must be text', ['tags', 1]]
				]
			);
			// Rules run once the types pass.
			expect(
				messages(custom.verify({email: 'a', tags: ['a', ' '], home: {zip: 'x'}, plain: 'x'}))
			).toEqual([['Tags must be text', ['tags', 1]]]);
		});

		it(`should replace the message when a nested schema's value is not an object`, () => {
			expect(messages(custom.verify({email: 'a', tags: [], home: 5, plain: 'x'}))).toEqual([
				['Enter an address', ['home']]
			]);
		});

		it(`should keep the messages of errors inside nested schemas`, () => {
			expect(messages(custom.verify({email: 'a', tags: [], home: {zip: 5}, plain: 'x'}))).toEqual([
				['Expected a string, received an integer', ['home', 'zip']]
			]);
		});

		it(`should ignore an empty message`, () => {
			expect(messages(custom.verify({email: 'a', tags: [], home: {zip: 'x'}, plain: 5}))).toEqual([
				['Expected a string, received an integer', ['plain']]
			]);
		});

		it(`should not change error codes`, () => {
			const result = custom.verify({email: 5, tags: [], home: {zip: 'x'}, plain: 'x'});

			expect(result.errorCode).toBe('schemas:C.email|field_does_not_support_value_type:number');
		});
	});

	it(`should use messages for Standard Schema issues`, () => {
		expect(schema['~standard'].validate({...base, id: 5, age: -1})).toStrictEqual({
			issues: [
				{message: 'Expected a string, received an integer', path: ['id']},
				{message: 'Expected a whole number, 0 or greater, received a negative integer', path: ['age']}
			]
		});
	});

	describe('received value labels', () => {
		class Point {}
		const cases: [unknown, string][] = [
			['', 'an empty string'],
			[NaN, 'NaN'],
			[Infinity, 'Infinity'],
			[-Infinity, '-Infinity'],
			[0, 'an integer'],
			[1n, 'a bigint'],
			[Symbol('s'), 'a symbol'],
			[() => 1, 'a function'],
			[Object.create(null), 'an object'],
			[new Map(), 'a Map'],
			[new Point(), 'a Point'],
			[new (class {})(), 'an object']
		];

		it.each(cases)(`should describe %p as %s`, (input, expected) => {
			expect(schemaReceivedLabel(input)).toBe(expected);
		});
	});
});
