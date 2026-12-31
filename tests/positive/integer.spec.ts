import {positiveInteger} from '../../src/positive/integer';
import {Ruleset} from '../../src/ruleset';

describe('positiveInteger', () => {
	for (const value of [0, -0, 1, 42, Number.MAX_SAFE_INTEGER]) {
		it(`should return true for ${value}`, () => {
			expect(positiveInteger(value)).toBe(true);
		});
	}

	for (const value of [-1, -42, 1.5, -0.5, NaN, Infinity, -Infinity, '1', null, undefined]) {
		it(`should return false for ${String(value)}`, () => {
			expect(positiveInteger(value)).toBe(false);
		});
	}

	it(`should pass is.positiveInteger() for 0`, async () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.positiveInteger());

		expect((await ruleset.verify(0)).ok).toBe(true);
		expect((await ruleset.verify(-1)).ok).toBe(false);
	});
});
