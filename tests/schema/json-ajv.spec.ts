import Ajv from 'ajv';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import {Schema, type JsonSchemaTarget} from '../../src';

/**
 * Checks `toJsonSchema` output with Ajv, a JSON Schema validator: for each input, Ajv and
 * `verify` must agree. The schema uses only types, no rules, so the JSON Schema describes all
 * of it. Ajv's strict mode also rejects keywords that don't belong in the target draft.
 */
const saved = new Schema({name: 'Saved', fields: {token: 'string'}});
const address = new Schema({name: 'Address', fields: {zip: 'string', unit: 'int?'}});
const order = new Schema({
	name: 'Order',
	fields: {
		id: 'uuid',
		email: 'email',
		site: 'url?',
		at: 'isodatetime',
		day: 'isodate?',
		qty: 'uint',
		price: 'number',
		note: 'string | null',
		tags: 'string[]',
		role: {types: 'role?', defaultValue: 'member'},
		ship: 'address',
		past: 'address[]?',
		pay: {
			types: 'object',
			discriminator: 'kind',
			variants: {card: {fields: {number: 'string', cvc: 'string?'}}, saved: {schema: saved}}
		},
		scores: {types: 'object?', values: 'uint'},
		point: {types: 'array?', items: ['number', 'number', 'string?']},
		kids: 'self[]?',
		meta: {types: 'object?', fields: {a: 'int | string[]'}}
	},
	custom: {enums: {role: ['admin', 'member']}, schemas: {address}}
});

const base = {
	id: '123e4567-e89b-42d3-a456-426614174000',
	email: 'a@b.co',
	at: '2027-01-01T00:00:00Z',
	qty: 1,
	price: 1.5,
	note: null,
	tags: ['a'],
	ship: {zip: '1'},
	pay: {kind: 'card', number: '4'}
};
const {tags: _tags, ...noTags} = base;

const cases: [string, unknown][] = [
	['required fields only', base],
	[
		'every optional field',
		{
			...base,
			site: 'https://x.com',
			day: '2027-02-28',
			role: 'admin',
			past: [{zip: '2', unit: 3}],
			scores: {a: 1},
			point: [1, 2],
			meta: {a: ['x']}
		}
	],
	['other variant', {...base, pay: {kind: 'saved', token: 't'}}],
	['nested self', {...base, kids: [{...base, kids: [base]}]}],
	['tuple with optional item', {...base, point: [1, 2, 'x']}],
	['bad uuid', {...base, id: 'nope'}],
	['bad email', {...base, email: 'nope'}],
	['negative uint', {...base, qty: -1}],
	['fractional uint', {...base, qty: 1.5}],
	['string for number', {...base, price: '1'}],
	['number for string | null', {...base, note: 5}],
	['bad array item', {...base, tags: ['a', 1]}],
	['value not in enum', {...base, role: 'owner'}],
	['nested schema missing field', {...base, ship: {}}],
	['nested schema unknown key', {...base, ship: {zip: '1', extra: 1}}],
	['bad item in schema array', {...base, past: [{zip: 2}]}],
	['unknown variant', {...base, pay: {kind: 'cash'}}],
	['variant missing field', {...base, pay: {kind: 'card'}}],
	['variant unknown key', {...base, pay: {kind: 'saved', token: 't', number: '4'}}],
	['bad record value', {...base, scores: {a: -1}}],
	['tuple too short', {...base, point: [1]}],
	['tuple too long', {...base, point: [1, 2, 'x', 4]}],
	['bad nested self', {...base, kids: [{...base, qty: 'x'}]}],
	['bad inline field', {...base, meta: {a: 1.5}}],
	['unknown key', {...base, extra: true}],
	['date for date-time', {...base, at: '2027-01-01'}],
	['impossible date', {...base, day: '2027-02-30'}],
	['bad url', {...base, site: 'not a url'}],
	['missing field', noTags]
];

const validators: Record<JsonSchemaTarget, () => Ajv> = {
	'draft-2020-12': () => new Ajv2020({strict: true, strictTuples: false, allErrors: true}),
	'draft-07': () => new Ajv({strict: true, strictTuples: false, allErrors: true})
};

describe.each(Object.keys(validators) as JsonSchemaTarget[])('Schema toJsonSchema with Ajv, %s', (target) => {
	const json = order.toJsonSchema({target: target});
	const ajv = validators[target]();
	addFormats(ajv);

	it(`should compile in Ajv strict mode`, () => {
		expect(json.ok).toBe(true);
		expect(() => ajv.compile(json.data!)).not.toThrow();
	});

	it(`should have valid and invalid cases`, () => {
		const valid = cases.filter(([, input]) => order.verify(input).ok);
		expect(valid.length).toBe(5);
	});

	it.each(cases)(`should agree with verify: %s`, (_name, input) => {
		const validate = ajv.compile(json.data!);

		expect(validate(input)).toBe(order.verify(input).ok);
	});
});
