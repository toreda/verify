import {resultOk} from '../../src/result';
import {Schema} from '../../src/schema';

describe('Overlapping field types', () => {
	const address = new Schema({name: 'Address', fields: {zip: 'string'}});
	const custom = {
		schemas: {address},
		enums: {role: ['admin', 'member'], level: [1, 2], mixed: ['a', 1]},
		types: {
			phone: {base: 'string'},
			port: {base: 'uint'},
			mobile: {base: 'phone'},
			local: {base: 'mobile'}
		},
		verifiers: {mailbox: (v: unknown) => resultOk(v)}
	} as const;

	function mk(types: unknown, extra: object = {}): Schema<any, any, any> {
		return new Schema<any, any, any>({name: 'S', fields: {a: {types: types, ...extra}}, custom: custom});
	}

	const overlapping: [unknown, string, string][] = [
		[['number', 'int'], 'number', 'int'],
		[['int', 'number'], 'number', 'int'],
		[['int', 'uint'], 'int', 'uint'],
		[['number', 'uint'], 'number', 'uint'],
		[['string', 'url'], 'string', 'url'],
		[['url', 'iterable'], 'iterable', 'url'],
		[['string', 'iterable'], 'iterable', 'string'],
		[['array', 'iterable'], 'iterable', 'array'],
		[['function', 'time'], 'function', 'time'],
		[['time', 'function'], 'function', 'time'],
		[['string', 'phone'], 'string', 'phone'],
		[['phone', 'string'], 'string', 'phone'],
		[['iterable', 'phone'], 'iterable', 'phone'],
		[['int', 'port'], 'int', 'port'],
		[['number', 'port'], 'number', 'port'],
		[['string', 'role'], 'string', 'role'],
		[['number', 'level'], 'number', 'level'],
		[['uint', 'level'], 'uint', 'level'],
		[['object', 'address'], 'object', 'address'],
		[['string[]', 'phone[]'], 'string', 'phone'],
		[['number?', 'int'], 'number', 'int'],
		[['null', 'string', 'phone'], 'string', 'phone'],
		[['phone', 'mobile'], 'phone', 'mobile'],
		[['mobile', 'phone'], 'phone', 'mobile'],
		[['phone', 'local'], 'phone', 'local'],
		[['string', 'local'], 'string', 'local'],
		[['iterable', 'mobile'], 'iterable', 'mobile']
	];

	it.each(overlapping)(`should throw for %p`, (types, wide, narrow) => {
		expect(() => mk(types)).toThrow(
			`Schema 'S' field 'a' lists '${wide}' and '${narrow}'. Every '${narrow}' value is also a '${wide}' value`
		);
	});

	it(`should throw for 'array' or 'iterable' next to array item types`, () => {
		expect(() => mk(['string[]', 'array'])).toThrow(`lists 'array' and 'string[]'`);
		expect(() => mk(['iterable', 'int[]'])).toThrow(`lists 'iterable' and 'int[]'`);
	});

	const allowed: [string, unknown, object][] = [
		['different types', ['string', 'int', 'null'], {}],
		['object and time', ['object', 'time'], {}],
		['a type and its array', ['string', 'string[]'], {}],
		['a narrow type and the array of its base', ['phone', 'string[]'], {}],
		['a custom type and null', ['phone', 'null'], {}],
		['two custom types with the same base', ['phone', 'mailbox'], {}],
		['two custom types built on different bases', ['mobile', 'port'], {}],
		['a verifier and its likely base', ['string', 'mailbox'], {}],
		['an enum with values of several kinds', ['string', 'mixed'], {}],
		['an enum and a type of another kind', ['string', 'level'], {}],
		['an int enum and url', ['url', 'level'], {}],
		['object with fields and a named schema', ['object', 'address'], {fields: {b: 'string'}}],
		['object with values and a named schema', ['object', 'address'], {values: 'int'}],
		['array as a tuple next to item types', ['string[]', 'array'], {items: ['int']}],
		['the same type twice', ['string', 'string'], {}]
	];

	it.each(allowed)(`should allow %s`, (_name, types, extra) => {
		expect(() => mk(types, extra)).not.toThrow();
	});

	it(`should check nested fields, record values, and tuple items`, () => {
		expect(() => mk('object', {fields: {b: ['number', 'int']}})).toThrow(
			`Schema 'S.a' field 'b' lists 'number' and 'int'`
		);
		expect(() => mk('object', {values: ['string', 'phone']})).toThrow(
			`field 'a' values lists 'string' and 'phone'`
		);
		expect(() => mk('array', {items: [['int', 'uint']]})).toThrow(
			`field 'a' item 0 lists 'int' and 'uint'`
		);
	});
});
