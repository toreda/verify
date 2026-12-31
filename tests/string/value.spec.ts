import {stringValue} from '../../src/string/value';

describe('stringValue', () => {
	it(`should return a string value`, () => {
		expect(stringValue('fallback', 'value')).toBe('value');
		expect(stringValue('fallback', '')).toBe('');
	});

	for (const value of [undefined, null, 1, true, {}, [], ['a']]) {
		it(`should return fallback for ${JSON.stringify(value)}`, () => {
			expect(stringValue('fallback', value)).toBe('fallback');
		});
	}

	it(`should return null when no value passes and the fallback is not a string`, () => {
		expect(stringValue(10 as any, 1)).toBeNull();
		expect(stringValue(undefined as any)).toBeNull();
	});

	it(`should return the first string value`, () => {
		expect(stringValue('fallback', undefined, 'first', 'second')).toBe('first');
	});

	it(`should not treat the first argument as a value`, () => {
		expect(stringValue('fallback')).toBe('fallback');
		expect(stringValue('fallback', 10)).toBe('fallback');
	});
});
