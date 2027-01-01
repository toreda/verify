import {Schema} from '../../src/schema';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function errorsOf(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

describe('Format type names', () => {
	const event = new Schema({
		name: 'Event',
		fields: {
			id: 'uuid',
			organizer: 'email',
			day: 'isodate',
			startsAt: 'isodatetime',
			created: 'date?',
			cc: 'email[]?'
		}
	});
	const valid = {
		id: '123e4567-e89b-12d3-a456-426614174000',
		organizer: 'a@example.com',
		day: '2024-02-29',
		startsAt: '2024-02-29T10:00:00Z'
	};

	it(`should accept valid values and return them as they are`, () => {
		const created = new Date(0);
		const result = event.verify({...valid, created: created, cc: ['b@example.com']});

		expect(result.ok).toBe(true);
		expect(result.data?.created).toBe(created);
		expect(result.data?.day).toBe('2024-02-29');
	});

	it(`should describe what each format expected`, () => {
		const result = event.verify({
			id: 'x',
			organizer: 'a@',
			day: '2023-02-29',
			startsAt: '2024-02-29T10:00:00',
			created: new Date('x'),
			cc: ['b@example.com', 5]
		});

		expect(errorsOf(result)).toEqual([
			['Expected a UUID, received a string', ['id']],
			['Expected an email address, received a string', ['organizer']],
			['Expected a date like 2024-01-31, received a string', ['day']],
			['Expected a date and time like 2024-01-31T09:30:00Z, received a string', ['startsAt']],
			['Expected a valid Date, received an invalid Date', ['created']],
			['Expected an email address, received an integer', ['cc', 1]]
		]);
	});

	it(`should not accept date strings for date, or Dates for the string formats`, () => {
		expect(event.verify({...valid, created: '2024-02-29'}).ok).toBe(false);
		expect(event.verify({...valid, day: new Date(0)}).ok).toBe(false);
	});

	it.each([
		['string', 'email'],
		['string', 'uuid'],
		['iterable', 'isodate'],
		['string', 'isodatetime'],
		['object', 'date']
	])(`should not allow %s and %s in the same field`, (wide, narrow) => {
		expect(() => new Schema<any, any, any>({name: 'S', fields: {a: [wide, narrow]}})).toThrow(
			`Schema 'S' field 'a' lists '${wide}' and '${narrow}'.`
		);
	});

	it(`should allow formats of different kinds in one field`, () => {
		const schema = new Schema({name: 'S', fields: {when: 'isodate | isodatetime | date'}});

		expect(schema.verify({when: '2024-02-29'}).ok).toBe(true);
		expect(schema.verify({when: '2024-02-29T10:00:00Z'}).ok).toBe(true);
		expect(schema.verify({when: new Date(0)}).ok).toBe(true);
		expect(errorsOf(schema.verify({when: 'soon'}))).toEqual([
			[
				'Expected a date like 2024-01-31, a date and time like 2024-01-31T09:30:00Z, or a valid Date, received a string',
				['when']
			]
		]);
	});

	it.each(['email', 'uuid', 'isodate', 'isodatetime', 'date'])(
		`should not allow a custom type named %s`,
		(name) => {
			expect(
				() =>
					new Schema<any, any, any>({
						name: 'S',
						fields: {a: 'string'},
						custom: {enums: {[name]: ['a']}}
					})
			).toThrow(`Schema 'S' custom type '${name}' has the name of a built-in type.`);
		}
	);
});
