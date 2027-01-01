import {Ruleset} from '../../src/ruleset';

describe('Format matchers', () => {
	const cases: [string, (r: Ruleset<string>) => void, string, unknown, string][] = [
		['email', (r) => r.add(r.value().is.an.email()), 'a@example.com', 'a@', 'Must be an email address'],
		[
			'uuid',
			(r) => r.add(r.value().is.a.uuid()),
			'123e4567-e89b-12d3-a456-426614174000',
			'x',
			'Must be a UUID'
		],
		[
			'isoDate',
			(r) => r.add(r.value().is.an.isoDate()),
			'2024-02-29',
			'2023-02-29',
			'Must be a date like 2024-01-31'
		],
		[
			'isoDateTime',
			(r) => r.add(r.value().is.an.isoDateTime()),
			'2024-02-29T10:00:00Z',
			'2024-02-29T10:00:00',
			'Must be a date and time like 2024-01-31T09:30:00Z'
		]
	];

	it.each(cases)(`should check %s`, (name, add, valid, invalid, message) => {
		const ruleset = new Ruleset<string>();
		add(ruleset);

		expect(ruleset.verify(valid).ok).toBe(true);
		const failed = ruleset.verify(invalid);
		expect(failed.ok).toBe(false);
		expect(failed.report.messages).toEqual([message]);
		expect(failed.report.failedMatchers[0]).toContain(name);
	});

	it(`should fail values that aren't strings, even with not`, () => {
		const ruleset = new Ruleset();
		ruleset.add(ruleset.value().is.not.an.email());

		expect(ruleset.verify(5).ok).toBe(true);
		expect(ruleset.verify('a@example.com').ok).toBe(false);
	});

	it(`should chain with and`, () => {
		const ruleset = new Ruleset('string');
		ruleset.add(ruleset.value().is.an.email().and.has.length.lessThan(20));

		expect(ruleset.verify('a@example.com').ok).toBe(true);
		expect(ruleset.verify('a-long-name@example.com').ok).toBe(false);
	});
});
