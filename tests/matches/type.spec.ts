import {matchesType} from '../../src/matches/type';

describe('matchesType', () => {
	it(`should match usable numbers for 'number'`, () => {
		expect(matchesType(1.5, 'number')).toBe(true);
		expect(matchesType(0, 'number')).toBe(true);
	});

	for (const value of [NaN, Infinity, -Infinity]) {
		it(`should not match ${value} for 'number'`, () => {
			expect(matchesType(value, 'number')).toBe(false);
		});
	}

	it(`should match other types by typeof`, () => {
		expect(matchesType('a', 'string')).toBe(true);
		expect(matchesType(true, 'boolean')).toBe(true);
		expect(matchesType(BigInt(1), 'bigint')).toBe(true);
		expect(matchesType(1, 'string')).toBe(false);
	});

	it(`should match arrays for array types`, () => {
		expect(matchesType([], 'number[]')).toBe(true);
		expect(matchesType(1, 'number[]')).toBe(false);
	});
});
