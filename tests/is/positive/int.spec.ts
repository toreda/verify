import {isPositiveInt} from '../../../src/is/positive/int';
import {Ruleset} from '../../../src/ruleset';

describe('isPositiveInt', () => {
	for (const value of [1, 42, Number.MAX_SAFE_INTEGER]) {
		it(`should return true for ${value}`, () => {
			expect(isPositiveInt(value)).toBe(true);
		});
	}

	// 0 is not positive. Use isUInt to accept it.
	for (const value of [0, -0, -1, -42, 1.5, -0.5, NaN, Infinity, -Infinity, '1', null, undefined]) {
		it(`should return false for ${String(value)}`, () => {
			expect(isPositiveInt(value)).toBe(false);
		});
	}

	it(`should pass is.a.positiveInt() only for integers above 0`, () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.a.positiveInt());

		expect(ruleset.verify(1).ok).toBe(true);
		expect(ruleset.verify(0).ok).toBe(false);
		expect(ruleset.verify(-1).ok).toBe(false);
	});
});
