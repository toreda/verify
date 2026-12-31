import {type RuleBuild, ruleCheck} from '../_util/rule/check';

describe('Failed matcher messages', () => {
	const cases: [string, RuleBuild, unknown, string][] = [
		['uint', (v) => v.is.a.uint(), -1, 'value (-1) is a uint'],
		['truthy', (v) => v.is.truthy(), 0, 'value (0) is truthy'],
		['atMost', (v) => v.contains.atMost(1), [1, 2], 'value contains atMost 1'],
		['atLeast', (v) => v.contains.atLeast(3), [1, 2], 'value contains atLeast 3'],
		['exactly', (v) => v.contains.exactly(3), [1, 2], 'value contains exactly 3'],
		['int', (v) => v.is.an.int(), 1.5, 'value (1.5) is an int'],
		['odd', (v) => v.is.odd(), 2, 'value (2) is odd'],
		['even', (v) => v.is.even(), 3, 'value (3) is even'],
		['positiveInt', (v) => v.is.a.positiveInt(), 0, 'value (0) is a positiveInt'],
		['negativeInt', (v) => v.is.a.negativeInt(), 1, 'value (1) is a negativeInt'],
		['between', (v) => v.is.between(0, 10), 20, 'value (20) is between 0, 10'],
		['be.between', (v) => v.must.be.between(0, 10), 20, 'value (20) must be between 0, 10'],
		['oneOf', (v) => v.contains.oneOf(['a', 'b']), ['c'], 'value contains oneOf a,b'],
		['noneOf', (v) => v.contains.noneOf(['a', 'b']), ['a'], 'value contains noneOf a,b'],
		['is.oneOf', (v) => v.is.oneOf(['a', 'b']), 'c', 'value (c) is oneOf a,b'],
		['be.oneOf', (v) => v.must.be.oneOf(['a']), 'c', 'value (c) must be oneOf a'],
		['>=', (v) => v.is.greaterThanOrEqualTo(5), 4, 'value (4) is >= 5'],
		['<=', (v) => v.is.lessThanOrEqualTo(5), 6, 'value (6) is <= 5']
	];

	it.each(cases)(`should describe %s with its name and arguments`, (_name, build, input, expected) => {
		const result = ruleCheck(build, input);

		expect(result?.failedMatchers).toEqual([expected]);
	});

	const notCases: [string, RuleBuild, unknown, string][] = [
		['is.not', (v) => v.is.not.lessThan(5), 1, 'value (1) is not < 5'],
		['must.not.be', (v) => v.must.not.be.greaterThan(0), 5, 'value (5) must not be > 0'],
		['does.not.contain', (v) => v.does.not.contain.oneOf(['a']), ['a'], 'value does not contain oneOf a'],
		['has.not.length', (v) => v.has.not.length.equalTo(3), 'abc', 'value.length (abc) has not === 3'],
		['contains.not', (v) => v.contains.not.oneOf(['a']), ['a'], 'value contains not oneOf a']
	];

	it.each(notCases)(`should include 'not' for %s`, (_name, build, input, expected) => {
		const result = ruleCheck(build, input);

		expect(result?.failedMatchers).toEqual([expected]);
	});

	const chainCases: [string, RuleBuild, unknown, string[]][] = [
		['and', (v) => v.is.greaterThan(0).and.is.lessThan(100), 150, ['value (150) is < 100']],
		['and.not', (v) => v.is.greaterThan(0).and.not.is.equalTo(5), 5, ['value (5) not is === 5']],
		['not before and', (v) => v.is.not.equalTo(1).and.is.greaterThan(10), 5, ['value (5) is > 10']],
		['must.be and', (v) => v.must.be.greaterThan(0).and.is.lessThan(5), -1, ['value (-1) must be > 0']],
		['or', (v) => v.is.equalTo(1).or.is.equalTo(2), 3, ['value (3) is === 1', 'value (3) is === 2']]
	];

	it.each(chainCases)(
		`should describe only the failed matcher's own segment after %s`,
		(_name, build, input, expected) => {
			const result = ruleCheck(build, input);

			expect(result?.failedMatchers).toEqual(expected);
		}
	);

	it(`should shorten long values`, () => {
		const result = ruleCheck((v) => v.is.equalTo('a'), 'x'.repeat(5_000_000));
		const message = result?.failedMatchers[0] ?? '';

		expect(message.length).toBeLessThan(400);
		expect(message).toContain(`${'x'.repeat(256)}... 5000000 chars)`);
		expect(message.endsWith('is === a')).toBe(true);
	});

	it(`should shorten long array arguments`, () => {
		const list = Array.from({length: 10000}, (_, i) => i);
		const result = ruleCheck((v) => v.contains.oneOf(list), [-1]);
		const message = result?.failedMatchers[0] ?? '';

		expect(message.length).toBeLessThan(400);
		expect(message.startsWith('value contains oneOf 0,1,2,')).toBe(true);
		expect(message.endsWith('... 10000 items')).toBe(true);
	});

	it(`should not shorten short array arguments`, () => {
		const result = ruleCheck((v) => v.contains.allOf([1, 2, 3]), []);

		expect(result?.failedMatchers).toEqual(['value contains allOf 1,2,3']);
	});
});
