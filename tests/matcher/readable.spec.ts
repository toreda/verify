import {Ruleset} from '../../src/ruleset';
import {type RuleBuild, ruleCheck} from '../_util/rule/check';

describe('Readable matcher messages', () => {
	function isSlug(): boolean {
		return false;
	}

	const cases: [RuleBuild, unknown, string][] = [
		[(v) => v.is.lessThan(4), 9, 'Must be less than 4'],
		[(v) => v.is.lessThanOrEqualTo(4), 9, 'Must be at most 4'],
		[(v) => v.is.greaterThan(4), 1, 'Must be greater than 4'],
		[(v) => v.is.greaterThanOrEqualTo(4), 1, 'Must be at least 4'],
		[(v) => v.is.equalTo(4), 1, 'Must be 4'],
		[(v) => v.is.between(0, 10), 20, 'Must be between 0 and 10'],
		[(v) => v.is.divisibleBy(3), 4, 'Must be divisible by 3'],
		[(v) => v.is.even(), 3, 'Must be an even integer'],
		[(v) => v.is.odd(), 2, 'Must be an odd integer'],
		[(v) => v.is.an.int(), 1.5, 'Must be an integer'],
		[(v) => v.is.a.uint(), -1, 'Must be a whole number, 0 or greater'],
		[(v) => v.is.a.positiveInt(), 0, 'Must be a positive integer'],
		[(v) => v.is.a.negativeInt(), 0, 'Must be a negative integer'],
		[(v) => v.is.NaN(), 1, 'Must be NaN'],
		[(v) => v.is.empty(), 'a', 'Must be empty'],
		[(v) => v.is.truthy(), 0, 'Must be truthy'],
		[(v) => v.is.iterable(), 1, 'Must be iterable'],
		[(v) => v.is.an.array(), 1, 'Must be an array'],
		[(v) => v.is.type('string'), 1, 'Must be of type string'],
		[
			(v) => v.must.match.atLeastOneType(['string', 'null']),
			1,
			'Must match one of the types string, null'
		],
		[(v) => v.is.oneOf(['a', 'b']), 'c', 'Must be one of a, b'],
		[(v) => v.contains.oneOf(['a', 'b']), ['c'], 'Must contain one of a, b'],
		[(v) => v.contains.allOf(['a', 'b']), ['a'], 'Must contain all of a, b'],
		[(v) => v.contains.noneOf(['a']), ['a'], 'Must contain none of a'],
		[(v) => v.contains.atLeast(3), [1], 'Must contain at least 3 items'],
		[(v) => v.contains.atMost(1), [1, 2], 'Must contain at most 1 item'],
		[(v) => v.contains.exactly(2), [1], 'Must contain exactly 2 items'],
		[(v) => v.matches.pattern(/^\d+$/), 'x', 'Must match the pattern /^\\d+$/'],
		[(v) => v.must.satisfy(isSlug), 'x', 'Must satisfy isSlug'],
		[(v) => v.must.satisfy(isSlug, 'a slug'), 'x', 'Must satisfy a slug'],
		[(v) => v.must.satisfy(() => false), 'x', 'Must pass a custom check'],
		[(v) => v.must.haveProperty('id'), {}, 'Must have the property id'],
		[(v) => v.must.havePropertyWithType('id', 'int'), {}, 'Must have the property id with type int'],
		[(v) => v.is.an.ipv4Addr(), 'x', 'Must be an IPv4 address'],
		[(v) => v.is.an.ipv6Addr(), 'x', 'Must be an IPv6 address'],
		[(v) => v.is.an.html5Tag(), 'x', 'Must be an HTML5 tag name'],
		[(v) => v.has.length.lessThan(4), 'abcd', 'Length must be less than 4'],
		[(v) => v.has.length.between(1, 3), 'abcd', 'Length must be between 1 and 3'],
		[(v) => v.has.not.length.equalTo(3), 'abc', 'Length must not be 3'],
		[(v) => v.is.not.lessThan(5), 1, 'Must not be less than 5'],
		[(v) => v.must.not.be.greaterThan(0), 5, 'Must not be greater than 0'],
		[(v) => v.does.not.contain.oneOf(['a']), ['a'], 'Must not contain one of a'],
		[(v) => v.contains.not.oneOf(['a']), ['a'], 'Must not contain one of a'],
		[(v) => v.matches.not.pattern(/\s/), 'a b', 'Must not match the pattern /\\s/'],
		[(v) => v.is.greaterThan(0).and.is.lessThan(100), 150, 'Must be less than 100'],
		[(v) => v.is.greaterThan(0).and.not.is.equalTo(5), 5, 'Must not be 5'],
		[(v) => v.is.equalTo(0).or.is.greaterThan(10), 5, 'Must be 0, or must be greater than 10'],
		[(v) => v.is.equalTo(0n), 1n, 'Must be 0n']
	];

	it.each(cases)(`should describe %s`, (build, input, expected) => {
		expect(ruleCheck(build, input).messages).toEqual([expected]);
	});

	it(`should never include the value`, () => {
		const result = ruleCheck((v) => v.has.length.greaterThan(20), 'hunter2');

		expect(result.failedMatchers[0]).toContain('hunter2');
		expect(result.messages[0]).not.toContain('hunter2');
	});

	it(`should have one message for each failed matcher, like failedMatchers`, () => {
		const ruleset = new Ruleset<number>();
		const value = ruleset.value();
		ruleset.add(value.is.greaterThan(5), value.is.even());

		expect(ruleset.verify(3).report.messages).toEqual([
			'Must be greater than 5',
			'Must be an even integer'
		]);
	});

	it(`should have no messages when every rule passes`, () => {
		expect(ruleCheck((v) => v.is.lessThan(5), 1).messages).toEqual([]);
	});

	it(`should use messages for Standard Schema issues`, () => {
		const ruleset = new Ruleset<string>();
		ruleset.add(ruleset.value().has.length.lessThan(3));

		expect(ruleset['~standard'].validate('abcd')).toStrictEqual({
			issues: [{message: 'Length must be less than 3'}]
		});
	});
});
