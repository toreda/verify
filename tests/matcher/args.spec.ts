import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, RuleBuild, unknown, string];

describe('Matcher arguments', () => {
	describe('invalid arguments', () => {
		const cases: Case[] = [
			['divisibleBy 0', (v) => v.is.divisibleBy(0), 5, 'fail'],
			['not divisibleBy 0', (v) => v.is.not.divisibleBy(0), 5, 'fail'],
			['not divisibleBy NaN', (v) => v.is.not.divisibleBy(NaN), 5, 'fail'],
			['not divisibleBy 2', (v) => v.is.not.divisibleBy(2), 5, 'pass'],
			['not between NaN and 10', (v) => v.is.not.between(NaN, 10), 5, 'fail'],
			['not between 0 and 10', (v) => v.is.not.between(0, 10), 20, 'pass'],
			['not greaterThan a string', (v) => v.is.not.greaterThan('a'), 5, 'fail'],
			['not greaterThan NaN', (v) => v.is.not.greaterThan(NaN), 5, 'fail'],
			['not lessThan NaN', (v) => v.is.not.lessThan(NaN), 5, 'fail'],
			['not greaterThanOrEqualTo NaN', (v) => v.is.not.greaterThanOrEqualTo(NaN), 5, 'fail'],
			['not lessThanOrEqualTo a string', (v) => v.is.not.lessThanOrEqualTo('5'), 5, 'fail'],
			['length equalTo a string', (v) => v.has.length.equalTo('3'), 'abc', 'fail'],
			['not length equalTo a string', (v) => v.has.not.length.equalTo('3'), 'abc', 'fail']
		];

		it.each(cases)(`should check %s`, async (_name, build, input, expected) => {
			expect(await ruleOutcome(build, input)).toBe(expected);
		});

		it(`should say when arguments are invalid`, async () => {
			const result = await ruleCheck((v) => v.is.not.divisibleBy(0), 5);

			expect(result?.failedMatchers).toEqual([
				'value (5) [2 items] is divisible by 0 (invalid arguments)'
			]);
		});
	});

	describe('comparisons', () => {
		const cases: Case[] = [
			['>= with equal strings', (v) => v.is.greaterThanOrEqualTo('a'), 'a', 'fail'],
			['<= with equal strings', (v) => v.is.lessThanOrEqualTo('a'), 'a', 'fail'],
			['>= with equal arrays', (v) => v.is.greaterThanOrEqualTo([1]), [1], 'fail'],
			['>= with equal numbers', (v) => v.is.greaterThanOrEqualTo(5), 5, 'pass'],
			['<= with equal numbers', (v) => v.is.lessThanOrEqualTo(5), 5, 'pass'],
			['>= with a number string', (v) => v.is.greaterThanOrEqualTo(5), '5', 'fail'],
			['<= with a smaller number', (v) => v.is.lessThanOrEqualTo(5), 4, 'pass'],
			['<= with a larger number', (v) => v.is.lessThanOrEqualTo(5), 6, 'fail'],
			['lessThan Infinity', (v) => v.is.lessThan(Infinity), 5, 'pass'],
			['lessThan Infinity for Infinity', (v) => v.is.lessThan(Infinity), Infinity, 'fail'],
			['greaterThan -Infinity', (v) => v.is.greaterThan(-Infinity), 5, 'pass'],
			['lessThanOrEqualTo Infinity', (v) => v.is.lessThanOrEqualTo(Infinity), 5, 'pass'],
			['greaterThanOrEqualTo -Infinity', (v) => v.is.greaterThanOrEqualTo(-Infinity), 5, 'pass'],
			[
				'greaterThanOrEqualTo Infinity for Infinity',
				(v) => v.is.greaterThanOrEqualTo(Infinity),
				Infinity,
				'fail'
			],
			['length lessThan Infinity', (v) => v.has.length.lessThan(Infinity), 'abc', 'pass']
		];

		it.each(cases)(`should check %s`, async (_name, build, input, expected) => {
			expect(await ruleOutcome(build, input)).toBe(expected);
		});
	});

	describe('uint', () => {
		const cases: [unknown, string][] = [
			[5, 'pass'],
			[0, 'pass'],
			[-1, 'fail'],
			[1.5, 'fail'],
			[Infinity, 'fail'],
			[NaN, 'fail'],
			['5', 'fail']
		];

		it.each(cases)(`should check %p`, async (input, expected) => {
			expect(await ruleOutcome((v) => v.is.a.uint(), input)).toBe(expected);
		});
	});
});
