import {Schema, type Infer, type SchemaInit} from '../../src/index';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
function assertType<T extends true>(): T | void {}

describe('Schema.create', () => {
	it(`should return the schema for a valid definition`, () => {
		const created = Schema.create({name: 'User', fields: {id: 'string', age: 'uint?'}});

		expect(created.ok).toBe(true);
		expect(created.errorCode).toBe('');
		expect(created.data).toBeInstanceOf(Schema);
		expect(created.data?.verify({id: 'a'}).data).toStrictEqual({id: 'a'});
	});

	it(`should infer the schema's types like the constructor`, () => {
		const created = Schema.create({name: 'User', fields: {id: 'string', tags: 'string[]?'}});
		if (!created.ok) {
			throw new Error(created.message);
		}

		assertType<Equal<Infer<typeof created.data>, {id: string; tags?: string[] | undefined}>>();

		// @ts-expect-error - definitions written in code are checked like the constructor's.
		const typo = Schema.create({name: 'User', fields: {id: 'strnig'}});
		expect(typo.ok).toBe(false);
	});

	it(`should return a frozen result`, () => {
		expect(Object.isFrozen(Schema.create({name: 'S', fields: {a: 'string'}}))).toBe(true);
		expect(Object.isFrozen(Schema.create({name: 'S', fields: {a: 'float'}} as SchemaInit))).toBe(true);
	});

	const cases: [string, unknown, string][] = [
		[
			'an unsupported type',
			{name: 'S', fields: {a: 'float'}},
			`Schema 'S' field 'a' has unsupported type 'float'.`
		],
		[
			'an unknown option',
			{name: 'S', fields: {a: {types: 'string', optional: true}}},
			`Schema 'S' field 'a' has unknown option 'optional'. Add '?' to the type, like 'string?'.`
		],
		[
			'a default on a required field',
			{name: 'S', fields: {a: {types: 'string', defaultValue: 'x'}}},
			`has a default value but isn't optional`
		],
		['overlapping types', {name: 'S', fields: {a: 'number | int'}}, `lists 'number' and 'int'`],
		[
			'fields that are a list',
			{name: 'S', fields: [{name: 'a'}]},
			`fields must be an object keyed by field name`
		],
		['missing fields', {name: 'S'}, `fields must be an object keyed by field name`],
		[
			'an invalid nested field',
			{name: 'S', fields: {a: {types: 'object', fields: {b: 'x'}}}},
			`unsupported type 'x'`
		],
		['an invalid custom type', {name: 'S', fields: {a: 'string'}, custom: {enums: {role: []}}}, `role`]
	];

	it.each(cases)(`should fail without throwing for %s`, (_name, init, message) => {
		const created = Schema.create(init as SchemaInit);

		expect(created.ok).toBe(false);
		expect(created.data).toBeNull();
		expect(created.errorCode).toBe('schemas:S|invalid_schema');
		expect(created.ok ? '' : created.message).toContain(message);
		expect(() => new Schema(init as SchemaInit)).toThrow(message);
	});

	it.each([
		['null', null],
		['undefined', undefined],
		['a string', 'User'],
		['a number', 5],
		['a definition without a name', {fields: {a: 'float'}}],
		['a definition whose name is not a string', {name: 5, fields: {a: 'float'}}]
	])(`should fail without throwing for %s`, (_name, init) => {
		const created = Schema.create(init as unknown as SchemaInit);

		expect(created.ok).toBe(false);
		expect(created.errorCode).toBe('schemas:|invalid_schema');
		expect(created.ok ? '' : created.message).not.toBe('');
	});

	it(`should fail without throwing when reading the definition throws`, () => {
		const init = {
			name: 'S',
			get fields(): never {
				throw 'no fields';
			}
		};
		const created = Schema.create(init as unknown as SchemaInit);

		expect(created.ok).toBe(false);
		expect(created.ok ? '' : created.message).toBe('no fields');
	});
});
