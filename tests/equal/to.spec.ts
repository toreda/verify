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
		it(`should return false for different objects`, () => {
			expect(equalTo({}, '{}')).toBe(false);
			expect(equalTo({}, {})).toBe(false);
			expect(equalTo('{}', {})).toBe(false);
			expect(equalTo(new Map(), new Map())).toBe(false);
		});

		it(`should return true when both values are the same object`, () => {
			const o = {a: 1};
			const map = new Map();
			const fn = (): number => 1;

			expect(equalTo(o, o)).toBe(true);
			expect(equalTo(map, map)).toBe(true);
			expect(equalTo(fn, fn)).toBe(true);
			expect(equalTo([o], [o])).toBe(true);
		});

		it(`should return true when both values are the same symbol`, () => {
			const s = Symbol('s');

			expect(equalTo(s, s)).toBe(true);
			expect(equalTo(Symbol('s'), Symbol('s'))).toBe(false);
		});

		it(`should return false when only one value is null`, () => {
			expect(equalTo(null, 'null')).toBe(false);
			expect(equalTo('null', null)).toBe(false);
		});

		it(`should return true when both values are null`, () => {
			expect(equalTo(null, null)).toBe(true);
		});

		it(`should return false when only one value is undefined`, () => {
			expect(equalTo(undefined, 'undefined')).toBe(false);
			expect(equalTo('undefined', undefined)).toBe(false);
			expect(equalTo(undefined, null)).toBe(false);
		});

		it(`should return true when both values are undefined`, () => {
			expect(equalTo(undefined, undefined)).toBe(true);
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

	describe('NaN', () => {
		it(`should return false when both values are NaN`, () => {
			expect(equalTo(NaN, NaN)).toBe(false);
		});

		it(`should return false when one value is NaN`, () => {
			for (const other of [0, 1, null, undefined, '', 'NaN', Infinity, [NaN], {}]) {
				expect(equalTo(NaN, other)).toBe(false);
				expect(equalTo(other, NaN)).toBe(false);
			}
		});

		it(`should return true for 0 and -0`, () => {
			expect(equalTo(0, -0)).toBe(true);
		});
	});

	describe('nested arrays', () => {
		it(`should compare the items of nested arrays`, () => {
			expect(equalTo([[1, 2], [3]], [[1, 2], [3]])).toBe(true);
			expect(equalTo([[1, 2], [3]], [[1, 2], [4]])).toBe(false);
			expect(equalTo([[1]], [1])).toBe(false);
		});

		it(`should compare arrays which contain themselves`, () => {
			const a: unknown[] = [1];
			a.push(a);
			const b: unknown[] = [1];
			b.push(b);
			const c: unknown[] = [2];
			c.push(c);

			expect(equalTo(a, b)).toBe(true);
			expect(equalTo(a, c)).toBe(false);
		});
	});

	describe('NaN in arrays', () => {
		it(`should return false when both arrays have NaN in the same place`, () => {
			expect(equalTo([1, NaN], [1, NaN])).toBe(false);
			expect(equalTo([[NaN]], [[NaN]])).toBe(false);
		});

		it(`should return false when only one array has NaN`, () => {
			expect(equalTo([NaN], [1])).toBe(false);
			expect(equalTo([1], [NaN])).toBe(false);
		});
	});
});
