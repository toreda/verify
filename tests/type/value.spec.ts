import {typeValue} from '../../src/type/value';

const isString = (value: unknown): value is string => typeof value === 'string';

describe('typeValue', () => {
	it(`should return the value when it passes the test`, () => {
		expect(typeValue(isString, 'fallback', 'value')).toBe('value');
	});

	it(`should return fallback when the value fails the test`, () => {
		expect(typeValue(isString, 'fallback', 10)).toBe('fallback');
	});

	it(`should return the first value that passes the test`, () => {
		expect(typeValue(isString, 'fallback', 1, null, 'first', 'second')).toBe('first');
	});

	it(`should return fallback when no value passes the test`, () => {
		expect(typeValue(isString, 'fallback', 1, null, undefined, {})).toBe('fallback');
	});

	it(`should return fallback when no values are given`, () => {
		expect(typeValue(isString, 'fallback')).toBe('fallback');
	});

	it(`should return fallback for an undefined value`, () => {
		expect(typeValue(isString, 'fallback', undefined)).toBe('fallback');
	});

	it(`should return an empty string when it passes the test`, () => {
		expect(typeValue(isString, 'fallback', '')).toBe('');
	});

	for (const testFn of [undefined, null, 'string', 1, {}]) {
		it(`should return null when testFn is ${String(testFn)}, because nothing can be checked`, () => {
			expect(typeValue(testFn as any, 'fallback', 'value')).toBeNull();
		});
	}

	it(`should only accept a test result of true, for values and fallback`, () => {
		const truthy = ((value: unknown) => (value ? 1 : 0)) as any;

		expect(typeValue(truthy, 'fallback', 'value')).toBeNull();
	});

	describe('fallback validation', () => {
		it(`should return a fallback that passes the test`, () => {
			expect(typeValue(isString, 'fallback', 1)).toBe('fallback');
		});

		it(`should return null when the fallback fails the test`, () => {
			expect(typeValue(isString, 10 as any, 1)).toBeNull();
			expect(typeValue(isString, undefined as any)).toBeNull();
		});

		it(`should still return a valid value when the fallback fails the test`, () => {
			expect(typeValue(isString, 10 as any, 1, 'value')).toBe('value');
		});

		it(`should not call the test on the fallback when a value passes`, () => {
			const test = jest.fn((value: unknown): value is string => typeof value === 'string');
			typeValue(test as any, 'fallback', 'value');

			expect(test).toHaveBeenCalledTimes(1);
			expect(test).toHaveBeenCalledWith('value');
		});
	});
});
