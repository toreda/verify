import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function errorsOf(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

describe('Union type strings', () => {
	const schema = new Schema({
		name: 'U',
		fields: {
			a: 'string | null',
			b: 'int|string[]?',
			c: ['string | null', 'int'],
			d: '  boolean   |   undefined  ',
			e: {types: 'object', fields: {f: 'int | null'}},
			role: {types: 'role | null | undefined', defaultValue: null}
		},
		custom: {enums: {role: ['admin', 'member']}}
	});
	const base = {a: 'x', c: 1, e: {f: null}};

	it(`should accept a value matching any member`, () => {
		expect(schema.verify({...base, a: null, b: ['x'], c: null, d: true}).data).toStrictEqual({
			a: null,
			b: ['x'],
			c: null,
			d: true,
			e: {f: null},
			role: null
		});
		expect(schema.verify({...base, b: 5, c: 'x'}).ok).toBe(true);
	});

	it(`should describe every member when no member matches`, () => {
		const result = schema.verify({...base, a: 5, c: true, e: {f: 'x'}, role: 'guest'});

		expect(errorsOf(result)).toEqual([
			['Expected a string or null, received an integer', ['a']],
			['Expected a string, null, or an integer, received a boolean', ['c']],
			['Expected an integer or null, received a string', ['e', 'f']],
			["Expected one of 'admin', 'member', null, or undefined", ['role']]
		]);
		expect(result.errorCode).toBe(schemaError('field_does_not_support_value_type:number', 'U.a'));
	});

	it(`should make a field optional when a member is optional or undefined`, () => {
		expect(schema.verify(base).data).toStrictEqual({...base, role: null});
	});

	it(`should match each member like a list entry, with operators`, () => {
		expect(errorsOf(schema.verify({...base, b: ['x', 1]}))).toEqual([
			['Expected a string, received an integer', ['b', 1]]
		]);
	});

	it(`should throw for an empty member`, () => {
		for (const types of ['string |', '| null', 'string || null', ' | ']) {
			expect(() => new Schema<any, any, any>({name: 'S', fields: {a: types}})).toThrow(
				`Schema 'S' field 'a' has an empty type in a union`
			);
		}
	});

	it(`should throw for an unsupported member, naming it`, () => {
		expect(() => new Schema<any, any, any>({name: 'S', fields: {a: 'string | strnig'}})).toThrow(
			`Schema 'S' field 'a' has unsupported type 'strnig'`
		);
		expect(() => new Schema<any, any, any>({name: 'S', fields: {a: 'string | int[][]'}})).toThrow(
			`Schema 'S' field 'a' has unsupported type 'int[]'`
		);
	});

	it(`should reject overlapping members, like lists do`, () => {
		expect(() => new Schema<any, any, any>({name: 'S', fields: {a: 'number | int'}})).toThrow(
			`lists 'number' and 'int'`
		);
		expect(
			() =>
				new Schema<any, any, any>({
					name: 'S',
					fields: {a: 'string | phone'},
					custom: {types: {phone: {base: 'string'}}}
				})
		).toThrow(`lists 'string' and 'phone'`);
		expect(() => new Schema<any, any, any>({name: 'S', fields: {a: ['string | null', 'url']}})).toThrow(
			`lists 'string' and 'url'`
		);
	});

	it(`should work in record values, tuple items, and variants`, () => {
		const shapes = new Schema({
			name: 'S',
			fields: {
				r: {types: 'object', values: 'int | null'},
				t: {types: 'array', items: ['string | int']},
				v: {types: 'object', discriminator: 'k', variants: {a: {fields: {x: 'string | null'}}}}
			}
		});

		expect(shapes.verify({r: {a: 1, b: null}, t: [1], v: {k: 'a', x: null}}).ok).toBe(true);
		expect(errorsOf(shapes.verify({r: {a: 'x'}, t: [true], v: {k: 'a', x: 1}}))).toEqual([
			['Expected an integer or null, received a string', ['r', 'a']],
			['Expected a string or an integer, received a boolean', ['t', 0]],
			['Expected a string or null, received an integer', ['v', 'x']]
		]);
	});
});
