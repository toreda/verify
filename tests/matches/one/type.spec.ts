import {matchesAnyType} from '../../../src/matches/one/type';

describe('matchesAnyType', () => {
	it(`should match when the value's type is listed`, () => {
		expect(matchesAnyType('a', ['number', 'string'])).toBe(true);
		expect(matchesAnyType(1.5, ['number', 'string'])).toBe(true);
	});

	it(`should not match when the value's type isn't listed`, () => {
		expect(matchesAnyType(true, ['number', 'string'])).toBe(false);
	});

	for (const value of [NaN, Infinity, -Infinity]) {
		it(`should not match ${value} for 'number'`, () => {
			expect(matchesAnyType(value, ['number', 'string'])).toBe(false);
		});
	}

	it(`should return false when types is not an array`, () => {
		expect(matchesAnyType('a', undefined)).toBe(false);
		expect(matchesAnyType('a', 'string' as any)).toBe(false);
	});
});
