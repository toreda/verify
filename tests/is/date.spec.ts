import {runInNewContext} from 'node:vm';
import {isDate} from '../../src/is/date';

describe('isDate', () => {
	it(`should return true for Date objects holding a real time`, () => {
		expect(isDate(new Date())).toBe(true);
		expect(isDate(new Date(0))).toBe(true);
		expect(isDate(new Date(-8.64e15))).toBe(true);
	});

	it(`should return true for Dates from another realm`, () => {
		expect(isDate(runInNewContext('new Date(0)'))).toBe(true);
	});

	it(`should return false for invalid Dates`, () => {
		expect(isDate(new Date('x'))).toBe(false);
		expect(isDate(new Date(NaN))).toBe(false);
	});

	it(`should return false for strings, numbers, and objects that only look like Dates`, () => {
		const fake = Object.create(Date.prototype) as Date;
		const tagged = {[Symbol.toStringTag]: 'Date', getTime: () => 0};

		for (const value of ['2024-01-31', 0, Date.now(), {}, null, undefined, fake, tagged]) {
			expect(isDate(value)).toBe(false);
		}
	});
});
