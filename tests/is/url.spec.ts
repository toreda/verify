import {isUrl} from '../../src/is/url';
import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {mockLog} from '../_util/log';

describe('isUrl', () => {
	for (const value of ['https://www.toreda.com', 'http://localhost:3000/a?b=1', 'https://[::1]/']) {
		it(`should return true for '${value}'`, () => {
			expect(isUrl(value)).toBe(true);
		});
	}

	const invalid: unknown[] = [
		'not a url',
		'www.toreda.com',
		'javascript:alert(1)',
		'ftp://example.com',
		'mailto:a@b.com',
		'myapp://open',
		'https:example.com',
		'https:///example.com',
		' https://example.com',
		'https://example.com ',
		'https://exa mple.com',
		'',
		undefined,
		null,
		1,
		{},
		new URL('https://example.com')
	];

	for (const value of invalid) {
		it(`should return false for ${JSON.stringify(value) ?? String(value)}`, () => {
			expect(isUrl(value)).toBe(false);
		});
	}

	it(`should narrow to string`, () => {
		const value: unknown = 'https://a.com';
		expect(isUrl(value) ? value.length : -1).toBe(13);
	});

	describe('url type', () => {
		const base = mockLog();

		it(`should apply isUrl rules to type('url') rules`, async () => {
			for (const [value, ok] of [
				['https://a.com', true],
				['javascript:alert(1)', false],
				['ftp://a.com', false]
			] as const) {
				const ruleset = new Ruleset<unknown>();
				ruleset.add(ruleset.value().is.type('url'));

				expect((await ruleset.verify(value)).ok).toBe(ok);
			}
		});

		it(`should apply isUrl rules to schema url fields`, async () => {
			const schema = new Schema<any, any, any>({
				name: 'S',
				base,
				fields: [{name: 'a', types: ['url']}]
			});

			expect((await schema.verify({data: {a: 'https://a.com'}, base})).ok).toBe(true);
			expect((await schema.verify({data: {a: 'javascript:alert(1)'}, base})).ok).toBe(false);
			expect((await schema.verify({data: {a: ' https://a.com'}, base})).ok).toBe(false);
		});
	});
});
