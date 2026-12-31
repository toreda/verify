import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, RuleBuild, unknown, string];

describe('is.NaN()', () => {
	const cases: Case[] = [
		['NaN', (v) => v.is.NaN(), NaN, 'pass'],
		['Number.NaN', (v) => v.is.NaN(), Number.NaN, 'pass'],
		['0', (v) => v.is.NaN(), 0, 'fail'],
		['1.5', (v) => v.is.NaN(), 1.5, 'fail'],
		['Infinity', (v) => v.is.NaN(), Infinity, 'fail'],
		['-Infinity', (v) => v.is.NaN(), -Infinity, 'fail'],
		['string NaN', (v) => v.is.NaN(), 'NaN', 'fail'],
		['string that is not a number', (v) => v.is.NaN(), 'abc', 'fail'],
		['undefined', (v) => v.is.NaN(), undefined, 'fail'],
		['null', (v) => v.is.NaN(), null, 'fail'],
		['object', (v) => v.is.NaN(), {}, 'fail'],
		['array with NaN', (v) => v.is.NaN(), [NaN], 'fail'],
		['Number object with NaN', (v) => v.is.NaN(), new Number(NaN), 'fail'],
		['not with NaN', (v) => v.is.not.NaN(), NaN, 'fail'],
		['not with a number', (v) => v.is.not.NaN(), 5, 'pass'],
		['not with a string', (v) => v.is.not.NaN(), 'NaN', 'pass'],
		['or with NaN', (v) => v.is.NaN().or.is.greaterThan(0), NaN, 'pass'],
		['or with a number', (v) => v.is.NaN().or.is.greaterThan(0), 5, 'pass'],
		['or with neither', (v) => v.is.NaN().or.is.greaterThan(0), -5, 'fail']
	];

	it.each(cases)(`should check %s`, async (_name, build, input, expected) => {
		expect(await ruleOutcome(build, input)).toBe(expected);
	});

	it(`should describe failures`, async () => {
		const result = await ruleCheck((v) => v.is.NaN(), 5);

		expect(result?.failedMatchers).toEqual(['value (5) [2 items] is NaN']);
	});
});
