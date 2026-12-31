import {typeNullValue} from '../../../src/type/value/null';

const isNumber = (value: unknown): value is number => typeof value === 'number';

describe('typeNullValue', () => {
	it(`should return the value when it passes the test`, () => {
		expect(typeNullValue(isNumber, 5, 10)).toBe(10);
	});

	it(`should return null values`, () => {
		expect(typeNullValue(isNumber, 5, null)).toBeNull();
	});

	it(`should return the first value that is null or passes the test`, () => {
		expect(typeNullValue(isNumber, 5, 'a', null, 10)).toBeNull();
		expect(typeNullValue(isNumber, 5, 'a', 10, null)).toBe(10);
	});

	it(`should return fallback for undefined and values that fail the test`, () => {
		expect(typeNullValue(isNumber, 5, undefined, 'a', {})).toBe(5);
	});

	it(`should return a null fallback`, () => {
		expect(typeNullValue(isNumber, null, 'a')).toBeNull();
	});

	it(`should return fallback when no values are given`, () => {
		expect(typeNullValue(isNumber, 5)).toBe(5);
	});

	for (const testFn of [undefined, null, 'number', 1, {}]) {
		it(`should return null when testFn is ${String(testFn)}, because nothing can be checked`, () => {
			expect(typeNullValue(testFn as any, 5, 10)).toBeNull();
		});
	}

	it(`should return null when the fallback is not null and fails the test`, () => {
		expect(typeNullValue(isNumber, 'five' as any, 'a')).toBeNull();
	});

	it(`should return a fallback that passes the test`, () => {
		expect(typeNullValue(isNumber, 5, 'a')).toBe(5);
	});
});
