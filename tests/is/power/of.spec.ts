import {isPowerOf} from '../../../src/is/power/of';

describe('isPowerOf', () => {
	const truthy: [unknown, number][] = [
		[1000, 10],
		[125, 5],
		[1e15, 10],
		[243, 3],
		[8, 2],
		[64, 4],
		[2 ** 53, 2],
		[3 ** 33, 3],
		[2, 2],
		[1, 2],
		[1, 10],
		[1, -3],
		[1, 0.5],
		[-8, -2],
		[16, -2],
		[0.25, 0.5],
		[2.25, 1.5],
		[-1, -1],
		[0, 0]
	];

	it.each(truthy)(`should return true for %p and base %p`, (value, base) => {
		expect(isPowerOf(value, base)).toBe(true);
	});

	const falsy: [unknown, number][] = [
		[1001, 10],
		[999, 10],
		[124, 5],
		[6, 2],
		[0.5, 2],
		[-8, 2],
		[8, -2],
		[0, 2],
		[5, 0],
		[5, 1],
		[-1, 1],
		[1, NaN],
		[2 ** 53 + 2, 2],
		[NaN, 2],
		[Infinity, 2],
		[-Infinity, 2],
		[8, Infinity],
		['8', 2],
		[null, 2],
		[undefined, 2],
		[8n, 2]
	];

	it.each(falsy)(`should return false for %p and base %p`, (value, base) => {
		expect(isPowerOf(value, base)).toBe(false);
	});

	it(`should match every power of 2 and 10 that is a safe integer`, () => {
		for (let n = 0; n <= 53; n++) {
			expect(isPowerOf(2 ** n, 2)).toBe(true);
		}

		for (let n = 0; n <= 15; n++) {
			expect(isPowerOf(10 ** n, 10)).toBe(true);
			expect(isPowerOf(10 ** n + 1, 10)).toBe(false);
		}
	});
});
