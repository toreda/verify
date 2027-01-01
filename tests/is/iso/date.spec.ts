import {isIsoDate} from '../../../src/is/iso/date';

describe('isIsoDate', () => {
	it.each(['2024-01-31', '2024-02-29', '2000-02-29', '0000-01-01', '9999-12-31', '2023-04-30'])(
		`should return true for %s`,
		(value) => {
			expect(isIsoDate(value)).toBe(true);
		}
	);

	it.each([
		'',
		'2023-02-29',
		'1900-02-29',
		'2024-04-31',
		'2024-13-01',
		'2024-00-10',
		'2024-01-00',
		'2024-1-31',
		'24-01-31',
		'+2024-01-31',
		'2024/01/31',
		'20240131',
		'2024-01-31T00:00:00Z',
		' 2024-01-31'
	])(`should return false for %j`, (value) => {
		expect(isIsoDate(value)).toBe(false);
	});

	it(`should return false for values that aren't strings`, () => {
		for (const value of [undefined, null, 20240131, new Date()]) {
			expect(isIsoDate(value)).toBe(false);
		}
	});
});
