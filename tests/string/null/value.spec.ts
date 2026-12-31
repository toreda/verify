import {stringNullValue} from '../../../src/string/null/value';

describe('stringNullValue', () => {
	it(`should return a string value`, () => {
		expect(stringNullValue('fallback', 'value')).toBe('value');
		expect(stringNullValue(null, '')).toBe('');
	});

	it(`should return a null value`, () => {
		expect(stringNullValue('fallback', null)).toBeNull();
	});

	for (const value of [undefined, 1, true, {}, []]) {
		it(`should return fallback for ${JSON.stringify(value)}`, () => {
			expect(stringNullValue('fallback', value)).toBe('fallback');
			expect(stringNullValue(null, value)).toBeNull();
		});
	}

	it(`should return null when no value passes and the fallback is neither a string nor null`, () => {
		expect(stringNullValue(10 as any, 1)).toBeNull();
	});
});
