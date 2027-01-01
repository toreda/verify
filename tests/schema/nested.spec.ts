import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function paths(result: unknown): (readonly unknown[])[] {
	return ((result as Errors).errors ?? []).map((error) => error.path);
}

describe('Inline nested objects', () => {
	const value = new Ruleset<string>().value();
	const user = new Schema({
		name: 'User',
		strict: false,
		fields: {
			id: 'string',
			home: {
				types: 'object',
				fields: {
					street: 'string',
					zip: {types: 'string', rules: [value.matches.pattern(/^\d{5}$/)]},
					geo: {types: 'object?', fields: {lat: 'number', lng: 'number'}}
				}
			},
			work: {types: ['object', 'null'], fields: {company: 'string'}},
			previous: {types: 'object[]?', fields: {zip: 'string', role: 'role?'}}
		},
		custom: {enums: {role: ['owner', 'renter']}}
	});
	const valid = {id: 'u1', home: {street: 'Main', zip: '02139'}, work: null};

	it(`should verify nested fields and return new objects with only the schema's fields`, () => {
		const input = {
			...valid,
			home: {street: 'Main', zip: '02139', extra: 1, geo: {lat: 1, lng: 2}},
			previous: [{zip: '1', role: 'owner'}]
		};
		const result = user.verify(input);

		expect(result.data).toStrictEqual({
			id: 'u1',
			home: {street: 'Main', zip: '02139', geo: {lat: 1, lng: 2}},
			work: null,
			previous: [{zip: '1', role: 'owner'}]
		});
		expect(result.data?.home).not.toBe(input.home);
	});

	it(`should report nested errors with their full path and error code`, () => {
		const result = user.verify({...valid, home: {street: 5, zip: '1', geo: {lat: 'x', lng: 1}}});

		expect(paths(result)).toEqual([
			['home', 'street'],
			['home', 'zip'],
			['home', 'geo', 'lat']
		]);
		expect(result.errorCode).toBe(
			schemaError('field_does_not_support_value_type:number', 'User.home.street')
		);
		expect((result as Errors).errors?.[1].message).toBe('Must match the pattern /^\\d{5}$/');
	});

	it(`should verify each item of an array of objects`, () => {
		const result = user.verify({...valid, previous: [{zip: '1'}, {zip: 2}, {zip: '3', role: 'guest'}]});

		expect(paths(result)).toEqual([
			['previous', 1, 'zip'],
			['previous', 2, 'role']
		]);
	});

	it(`should let nested fields use the parent's custom types`, () => {
		expect(user.verify({...valid, previous: [{zip: '1', role: 'renter'}]}).ok).toBe(true);
	});

	it(`should accept absent optional objects and null when the types allow it`, () => {
		expect(user.verify(valid).ok).toBe(true);
		expect(user.verify({...valid, work: {company: 'Acme'}}).ok).toBe(true);
	});

	it(`should fail values that aren't plain objects`, () => {
		const cases: [unknown, string][] = [
			['x', 'Expected an object, received a string'],
			[[], 'Expected an object, received an array'],
			[new Date(), 'Expected an object, received a Date'],
			[null, 'Expected an object, received null']
		];

		for (const [home, message] of cases) {
			const result = user.verify({...valid, home: home});
			expect(result.ok).toBe(false);
			expect((result as Errors).errors?.[0].message).toBe(message);
		}
	});

	it(`should fail a missing required object`, () => {
		expect(user.verify({id: 'u1', work: null}).errorCode).toBe(
			schemaError('missing_field_value', 'User.home')
		);
	});

	it(`should use the parent's strict setting`, () => {
		const strict = new Schema({
			name: 'S',
			strict: true,
			fields: {a: {types: 'object', fields: {b: 'string'}}}
		});

		expect(paths(strict.verify({a: {b: 'x', c: 1}}))).toEqual([['a', 'c']]);
		expect(user.verify({...valid, home: {street: 'Main', zip: '02139', c: 1}}).ok).toBe(true);
	});

	it(`should stop at the first nested error when allErrors is false`, () => {
		const result = user.verify({...valid, home: {street: 5, zip: 5}}, {allErrors: false});

		expect(paths(result)).toEqual([['home', 'street']]);
	});

	it(`should verify default values with the nested fields`, () => {
		const schema = new Schema({
			name: 'D',
			strict: false,
			fields: {
				opts: {types: 'object?', fields: {theme: 'string'}, defaultValue: {theme: 'light', x: 1}},
				bad: {types: 'object?', fields: {n: 'int'}, defaultValue: {n: 'x'}}
			}
		});
		const result = schema.verify({bad: {n: 1}});

		expect(result.data).toStrictEqual({opts: {theme: 'light'}, bad: {n: 1}});
		expect(paths(schema.verify({opts: {theme: 'dark'}}))).toEqual([['bad', 'n']]);
	});

	it(`should use the field message only for the object itself`, () => {
		const schema = new Schema({
			name: 'M',
			fields: {a: {types: 'object', fields: {b: 'string'}, message: 'Enter an address'}}
		});

		expect((schema.verify({a: 5}) as Errors).errors?.map((error) => error.message)).toEqual([
			'Enter an address'
		]);
		expect((schema.verify({a: {b: 5}}) as Errors).errors?.map((error) => error.message)).toEqual([
			'Expected a string, received an integer'
		]);
	});

	it(`should have nested paths in Standard Schema issues`, () => {
		expect(user['~standard'].validate({...valid, home: {street: 'x', zip: 5}})).toStrictEqual({
			issues: [{message: 'Expected a string, received an integer', path: ['home', 'zip']}]
		});
	});

	describe('schema', () => {
		const address = new Schema({
			name: 'Address',
			fields: {zip: 'string'},
			transform: (data) => ({postcode: data.zip})
		});
		const person = new Schema({
			name: 'Person',
			fields: {home: {types: 'object', schema: address}, others: {types: 'object[]?', schema: address}}
		});

		it(`should verify with the schema and use its transform`, () => {
			expect(person.verify({home: {zip: '1'}, others: [{zip: '2'}]}).data).toStrictEqual({
				home: {postcode: '1'},
				others: [{postcode: '2'}]
			});
		});

		it(`should report errors with the root schema's paths`, () => {
			const result = person.verify({home: {zip: '1'}, others: [{zip: 2}]});

			expect(result.errorCode).toBe(
				schemaError('field_does_not_support_value_type:number', 'Person.others.[0].zip')
			);
			expect(paths(result)).toEqual([['others', 0, 'zip']]);
		});
	});

	describe('construction', () => {
		const child = new Schema({name: 'C', fields: {}});
		const cases: [string, unknown, string][] = [
			[
				'fields without an object type',
				{types: 'string', fields: {a: 'string'}},
				`has fields but no 'object' type`
			],
			[
				'a schema without an object type',
				{types: 'string', schema: child},
				`has a schema but no 'object' type`
			],
			[
				'both fields and a schema',
				{types: 'object', fields: {}, schema: child},
				`has both fields and a schema`
			],
			['a schema that is not a schema', {types: 'object', schema: {}}, `schema is not a schema`],
			[
				'nested fields that are not an object',
				{types: 'object', fields: 'x'},
				`Schema 'P.a' fields must be an object`
			],
			[
				'an unsupported nested type',
				{types: 'object', fields: {b: 'strnig'}},
				`Schema 'P.a' field 'b' has unsupported type`
			]
		];

		it.each(cases)(`should throw for %s`, (_name, spec, message) => {
			expect(() => new Schema<any, any, any>({name: 'P', fields: {a: spec}})).toThrow(message);
		});
	});
});
