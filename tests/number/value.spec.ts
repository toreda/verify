import {numberValue} from '../../src/number/value';

describe('numberValue', () => {
	for (const value of [0, -1, 1.5, Number.MAX_VALUE, -Number.MAX_VALUE]) {
		it(`should return number ${value}`, () => {
			expect(numberValue(99, value)).toBe(value);
		});
	}

	for (const value of [NaN, Infinity, -Infinity]) {
		it(`should return fallback for ${value}, which isn't a usable number`, () => {
			expect(numberValue(99, value)).toBe(99);
		});
	}

	it(`should skip non-finite values and return the first usable number`, () => {
		expect(numberValue(99, NaN, Infinity, 7)).toBe(7);
	});

	for (const value of [undefined, null, '1', true, {}, [], BigInt(1)]) {
		it(`should return fallback for ${typeof value} ${String(value)}`, () => {
			expect(numberValue(99, value)).toBe(99);
		});
	}

	for (const fallback of [NaN, Infinity, -Infinity]) {
		it(`should return null when no value is usable and the fallback is ${fallback}`, () => {
			expect(numberValue(fallback, 'a')).toBeNull();
		});
	}

	it(`should return a usable value when the fallback is not usable`, () => {
		expect(numberValue(NaN, 'a', 3)).toBe(3);
	});

	it(`should return the first number value`, () => {
		expect(numberValue(99, undefined, 0, 5)).toBe(0);
	});
});
