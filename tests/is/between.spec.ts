import {isBetween} from '../../src/is/between';

describe('isBetween', () => {
	describe('Missing Arguments', () => {
		it(`should return false when left value is undefined`, () => {
			const result = isBetween(0, undefined as any, 10);

			expect(result).toBe(false);
		});

		it(`should return false when left value is null`, () => {
			const result = isBetween(0, null as any, 10);

			expect(result).toBe(false);
		});

		it(`should return false when right value is undefined`, () => {
			const result = isBetween(10, 0, undefined as any);

			expect(result).toBe(false);
		});

		it(`should return false when right value is null`, () => {
			const result = isBetween(10, 0, null as any);

			expect(result).toBe(false);
		});
	});

	describe('Non-Finite Numbers', () => {
		it(`should return false when left arg is Positive Infinity`, () => {
			const result = isBetween(10, Number.POSITIVE_INFINITY, 100);

			expect(result).toBe(false);
		});

		it(`should return true when left arg is Negative Infinity`, () => {
			const result = isBetween(10, Number.NEGATIVE_INFINITY, 100);

			expect(result).toBe(true);
		});

		it(`should return false when value arg is Positive Infinity`, () => {
			const result = isBetween(Number.POSITIVE_INFINITY, 1, 100);

			expect(result).toBe(false);
		});

		it(`should return false when value arg is Negative Infinity`, () => {
			const result = isBetween(Number.NEGATIVE_INFINITY, 1, 100);

			expect(result).toBe(false);
		});

		it(`should return true when right arg is Positive Infinity`, () => {
			const result = isBetween(10, 1, Number.POSITIVE_INFINITY);

			expect(result).toBe(true);
		});

		it(`should return false when right arg is Negative Infinity`, () => {
			const result = isBetween(10, 1, Number.NEGATIVE_INFINITY);

			expect(result).toBe(false);
		});
	});

	describe('NaN', () => {
		it(`should return false when any arg is NaN`, () => {
			expect(isBetween(10, NaN, 100)).toBe(false);
			expect(isBetween(NaN, 1, 100)).toBe(false);
			expect(isBetween(10, 1, NaN)).toBe(false);
		});
	});

	describe('Integer Values', () => {
		it(`should return false when all args are 0`, () => {
			const result = isBetween(0, 0, 0);

			expect(result).toBe(false);
		});

		it(`should return false when all args are the same integer value`, () => {
			const result = isBetween(111, 111, 111);

			expect(result).toBe(false);
		});

		it(`should return true when value is between integer args`, () => {
			const result = isBetween(10, 0, 20);

			expect(result).toBe(true);
		});

		it(`should return true when left arg is negative`, () => {
			const result = isBetween(0, -10, 10);

			expect(result).toBe(true);
		});

		it(`should return true when left and right args are negative`, () => {
			const result = isBetween(-10, -20, -5);

			expect(result).toBe(true);
		});
	});
});
