import {booleanValue} from '../../src/boolean/value';

describe('booleanValue', () => {
	it(`should return boolean values`, () => {
		expect(booleanValue(true, false)).toBe(false);
		expect(booleanValue(false, true)).toBe(true);
	});

	for (const value of [undefined, null, 0, 1, 'true', 'false', '', {}]) {
		it(`should return fallback for ${JSON.stringify(value)}`, () => {
			expect(booleanValue(true, value)).toBe(true);
			expect(booleanValue(false, value)).toBe(false);
		});
	}

	it(`should return null when no value passes and the fallback is not a boolean`, () => {
		expect(booleanValue('true' as any, 1)).toBeNull();
	});
});
