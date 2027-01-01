import {isIsoDateTime} from '../../../../src/is/iso/date/time';

describe('isIsoDateTime', () => {
	it.each([
		'2024-02-29T13:45:00Z',
		'2024-02-29T13:45:00.123Z',
		'2024-02-29T13:45:00.1+02:00',
		'2024-02-29T23:59:59-05:30',
		'2024-02-29T00:00:00+23:59',
		new Date(0).toISOString()
	])(`should return true for %s`, (value) => {
		expect(isIsoDateTime(value)).toBe(true);
	});

	it.each([
		'',
		'2024-02-29T13:45:00',
		'2024-02-29T13:45Z',
		'2024-02-29 13:45:00Z',
		'2024-02-29t13:45:00Z',
		'2024-02-29T13:45:00z',
		'2023-02-29T13:45:00Z',
		'2024-02-29T24:00:00Z',
		'2024-02-29T13:60:00Z',
		'2024-02-29T13:45:60Z',
		'2024-02-29T13:45:00.Z',
		'2024-02-29T13:45:00+2:00',
		'2024-02-29T13:45:00+0200',
		'2024-02-29T13:45:00+24:00',
		'2024-02-29T13:45:00+02:60',
		'2024-02-29',
		' 2024-02-29T13:45:00Z'
	])(`should return false for %j`, (value) => {
		expect(isIsoDateTime(value)).toBe(false);
	});

	it(`should return false for values that aren't strings`, () => {
		for (const value of [undefined, null, 0, new Date()]) {
			expect(isIsoDateTime(value)).toBe(false);
		}
	});
});
