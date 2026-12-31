import {negativeInteger} from '../../src/negative/integer';

describe('negativeInteger', () => {
	for (const value of [-1, -42, Number.MIN_SAFE_INTEGER]) {
		it(`should return true for ${value}`, () => {
			expect(negativeInteger(value)).toBe(true);
		});
	}

	for (const value of [0, -0, 1, -1.5, NaN, Infinity, -Infinity, '-1', null, undefined]) {
		it(`should return false for ${String(value)}`, () => {
			expect(negativeInteger(value)).toBe(false);
		});
	}
});
