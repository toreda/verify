import {equalTo} from '../../src/equal/to';

const EMPTY_STRING = '';

describe('equalTo', () => {
	it(`should return false and not perform type coercion when both args have the same value but different types`, () => {
		expect(equalTo(1, '1')).toBe(false);
		expect(equalTo('1', 1)).toBe(false);
	});

	describe('numbers', () => {
		it(`should return true when both values are 0`, () => {
			expect(equalTo(0, 0)).toBe(true);
		});

		it(`should return true when both values are 1`, () => {
			expect(equalTo(1, 1)).toBe(true);
		});

		it(`should return true when both values are -1`, () => {
			expect(equalTo(-1, -1)).toBe(true);
		});
	});

	describe('strings', () => {
		it(`should return true when comparing empty strings`, () => {
			expect(equalTo(EMPTY_STRING, EMPTY_STRING)).toBe(true);
		});

		it(`should return true when comparing different strings with the same content`, () => {
			const str1 = 'aaa';
			const str2 = 'aaa';
			expect(equalTo(str1, str2)).toBe(true);
		});
	});

	describe('booleans', () => {
		it(`should return true when both values are 'true'`, () => {
			expect(equalTo(true, true)).toBe(true);
		});

		it(`should return true when both values are 'false'`, () => {
			expect(equalTo(false, false)).toBe(true);
		});
	});

	describe('arrays', () => {
		it(`should return true when all items match`, () => {
			expect(equalTo([], [])).toBe(true);
			expect(equalTo([1], [1])).toBe(true);
			expect(equalTo([1, 'a', true], [1, 'a', true])).toBe(true);
		});

		it(`should return false when any item is different`, () => {
			expect(equalTo([1], [2])).toBe(false);
			expect(equalTo([9, 2, 3], [1, 2, 3])).toBe(false);
			expect(equalTo([1, 9, 3], [1, 2, 3])).toBe(false);
			expect(equalTo([1, 2, 9], [1, 2, 3])).toBe(false);
		});

		it(`should return false when lengths are different`, () => {
			expect(equalTo([1, 2], [1, 2, 3])).toBe(false);
			expect(equalTo([], [1])).toBe(false);
		});
	});

	describe('Unsupported types', () => {
		it(`should return false when either value is an object`, () => {
			expect(equalTo({}, '{}')).toBe(false);
			expect(equalTo({}, {})).toBe(false);
			expect(equalTo('{}', {})).toBe(false);
		});

		it(`should return false when only one value is null`, () => {
			expect(equalTo(null, 'null')).toBe(false);
			expect(equalTo('null', null)).toBe(false);
		});

		it(`should return true when both values are null`, () => {
			expect(equalTo(null, null)).toBe(true);
		});

		it(`should return false when either value is undefined`, () => {
			expect(equalTo(undefined, 'undefined')).toBe(false);
			expect(equalTo(undefined, undefined)).toBe(false);
			expect(equalTo('undefined', undefined)).toBe(false);
		});
	});

	describe('bigint', () => {
		it(`should return true for equal bigints`, () => {
			expect(equalTo(BigInt(5), BigInt(5))).toBe(true);
			expect(equalTo([BigInt(1)], [BigInt(1)])).toBe(true);
		});

		it(`should return false for different bigints`, () => {
			expect(equalTo(BigInt(5), BigInt(6))).toBe(false);
		});

		it(`should return false for a bigint and a number`, () => {
			expect(equalTo(BigInt(5), 5)).toBe(false);
		});
	});

	describe('NaN in arrays', () => {
		it(`should return true when both arrays have NaN in the same place`, () => {
			expect(equalTo([1, NaN], [1, NaN])).toBe(true);
		});

		it(`should return false when only one array has NaN`, () => {
			expect(equalTo([NaN], [1])).toBe(false);
			expect(equalTo([1], [NaN])).toBe(false);
		});
	});
});
