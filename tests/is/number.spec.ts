import {isNumber} from '../../src/is/number';

describe('isNumber', () => {
	for (const value of [0, -0, 1, -1, 1.5, Number.MAX_VALUE, -Number.MAX_VALUE, Number.MIN_VALUE]) {
		it(`should return true for ${value}`, () => {
			expect(isNumber(value)).toBe(true);
		});
	}

	for (const value of [NaN, Infinity, -Infinity]) {
		it(`should return false for ${value}, which isn't a usable number`, () => {
			expect(isNumber(value)).toBe(false);
		});
	}

	for (const value of [undefined, null, '1', '', true, {}, [], BigInt(1), new Number(1)]) {
		it(`should return false for non-number ${typeof value} ${String(value)}`, () => {
			expect(isNumber(value)).toBe(false);
		});
	}
});
