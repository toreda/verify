import {type RuleBuild, ruleCheck} from '../_util/rule/check';

describe('Failed matcher messages', () => {
	const cases: [string, RuleBuild, unknown, string][] = [
		['uint', (v) => v.is.a.uint(), -1, 'value (-1) [2 items] is uint'],
		['truthy', (v) => v.is.truthy(), 0, 'value (0) [2 items] is truthy'],
		['atMost', (v) => v.contains.atMost(1), [1, 2], 'value [2 items] contains atMost 1'],
		['atLeast', (v) => v.contains.atLeast(3), [1, 2], 'value [2 items] contains atLeast 3'],
		['exactly', (v) => v.contains.exactly(3), [1, 2], 'value [2 items] contains exactly 3'],
		['integer', (v) => v.is.integer(), 1.5, 'value (1.5) [2 items] is isInt()'],
		['odd', (v) => v.is.odd(), 2, 'value (2) [2 items] is %2!==0'],
		['even', (v) => v.is.even(), 3, 'value (3) [2 items] is %2===0'],
		['positiveInteger', (v) => v.is.positiveInteger(), -1, 'value (-1) [2 items] is posInt()'],
		['negativeInteger', (v) => v.is.negativeInteger(), 1, 'value (1) [2 items] is negInt()'],
		['between', (v) => v.is.between(0, 10), 20, 'value (20) [2 items] is between 0, 10'],
		['be.between', (v) => v.must.be.between(0, 10), 20, 'value (20) [3 items] must be between 0, 10'],
		['oneOf', (v) => v.contains.oneOf(['a', 'b']), ['c'], 'value [2 items] contains oneOf a,b'],
		['noneOf', (v) => v.contains.noneOf(['a', 'b']), ['a'], 'value [2 items] contains noneOf a,b'],
		['>=', (v) => v.is.greaterThanOrEqualTo(5), 4, 'value (4) [2 items] is >= 5'],
		['<=', (v) => v.is.lessThanOrEqualTo(5), 6, 'value (6) [2 items] is <= 5']
	];

	it.each(cases)(
		`should describe %s with its name and arguments`,
		async (_name, build, input, expected) => {
			const result = await ruleCheck(build, input);

			expect(result?.failedMatchers).toEqual([expected]);
		}
	);

	it(`should shorten long values`, async () => {
		const result = await ruleCheck((v) => v.is.equalTo('a'), 'x'.repeat(5_000_000));
		const message = result?.failedMatchers[0] ?? '';

		expect(message.length).toBeLessThan(400);
		expect(message).toContain(`${'x'.repeat(256)}... 5000000 chars)`);
		expect(message.endsWith('is === a')).toBe(true);
	});

	it(`should shorten long array arguments`, async () => {
		const list = Array.from({length: 10000}, (_, i) => i);
		const result = await ruleCheck((v) => v.contains.oneOf(list), [-1]);
		const message = result?.failedMatchers[0] ?? '';

		expect(message.length).toBeLessThan(400);
		expect(message.startsWith('value [2 items] contains oneOf 0,1,2,')).toBe(true);
		expect(message.endsWith('... 10000 items')).toBe(true);
	});

	it(`should not shorten short array arguments`, async () => {
		const result = await ruleCheck((v) => v.contains.allOf([1, 2, 3]), []);

		expect(result?.failedMatchers).toEqual(['value [2 items] contains allOf 1,2,3']);
	});
});
