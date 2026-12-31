import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';
import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, RuleBuild, unknown, string];

describe('Pattern rules', () => {
	const cases: Case[] = [
		['a matching string', (v) => v.matches.pattern(/^[a-z]+$/), 'abc', 'pass'],
		['a string that does not match', (v) => v.matches.pattern(/^[a-z]+$/), 'ab1', 'fail'],
		['a match inside an unanchored pattern', (v) => v.matches.pattern(/\d/), 'ab1', 'pass'],
		['an empty string', (v) => v.matches.pattern(/^$/), '', 'pass'],
		['flags on the pattern', (v) => v.matches.pattern(/^ABC$/i), 'abc', 'pass'],
		['must.match', (v) => v.must.match.pattern(/^\d{5}$/), '12345', 'pass'],
		[
			'must.match with a string that does not match',
			(v) => v.must.match.pattern(/^\d{5}$/),
			'1234',
			'fail'
		],
		['matches.not with a string that does not match', (v) => v.matches.not.pattern(/\s/), 'abc', 'pass'],
		['matches.not with a matching string', (v) => v.matches.not.pattern(/\s/), 'a c', 'fail'],
		['must.not.match', (v) => v.must.not.match.pattern(/\s/), 'abc', 'pass'],
		['a number, which is not converted to a string', (v) => v.matches.pattern(/\d/), 5, 'fail'],
		['not with a number', (v) => v.matches.not.pattern(/x/), 5, 'fail'],
		['null', (v) => v.matches.pattern(/null/), null, 'fail'],
		['an object with a matching toString', (v) => v.matches.pattern(/a/), {toString: () => 'a'}, 'fail'],
		['a pattern that is not a RegExp', (v) => v.matches.pattern('abc'), 'abc', 'fail'],
		['not with a pattern that is not a RegExp', (v) => v.matches.not.pattern('x'), 'abc', 'fail'],
		['a missing pattern', (v) => v.matches.pattern(), 'abc', 'fail']
	];

	it.each(cases)(`should check %s`, (_name, build, input, expected) => {
		expect(ruleOutcome(build, input)).toBe(expected);
	});

	describe('after and / or', () => {
		const linked: Case[] = [
			['and.matches', (v) => v.has.length.lessThan(5).and.matches.pattern(/^a/), 'abc', 'pass'],
			[
				'and.matches, left side fails',
				(v) => v.has.length.lessThan(3).and.matches.pattern(/^a/),
				'abc',
				'fail'
			],
			[
				'and.matches, right side fails',
				(v) => v.has.length.lessThan(5).and.matches.pattern(/^b/),
				'abc',
				'fail'
			],
			['and.matches.not', (v) => v.is.not.empty().and.matches.not.pattern(/\s/), 'abc', 'pass'],
			[
				'and.matches.not with a match',
				(v) => v.is.not.empty().and.matches.not.pattern(/\s/),
				'a c',
				'fail'
			],
			['and.not.matches', (v) => v.is.not.empty().and.not.matches.pattern(/\s/), 'a c', 'fail'],
			[
				'and.not.matches without a match',
				(v) => v.is.not.empty().and.not.matches.pattern(/\s/),
				'abc',
				'pass'
			],
			['or.matches, left side passes', (v) => v.is.equalTo('').or.matches.pattern(/^\d+$/), '', 'pass'],
			[
				'or.matches, right side passes',
				(v) => v.is.equalTo('').or.matches.pattern(/^\d+$/),
				'42',
				'pass'
			],
			['or.matches, neither side', (v) => v.is.equalTo('').or.matches.pattern(/^\d+$/), 'x', 'fail'],
			['or.not.matches', (v) => v.is.equalTo('x').or.not.matches.pattern(/x/), 'y', 'pass'],
			['and.matches.type', (v) => v.is.not.empty().and.matches.type('string'), 'a', 'pass'],
			[
				'or.matches.atLeastOneType',
				(v) => v.is.equalTo(1).or.matches.atLeastOneType(['string']),
				'a',
				'pass'
			],
			['and.matches with a number', (v) => v.is.truthy().and.matches.not.pattern(/x/), 5, 'fail']
		];

		it.each(linked)(`should check %s`, (_name, build, input, expected) => {
			expect(ruleOutcome(build, input)).toBe(expected);
		});

		it(`should describe only the matcher after the link`, () => {
			expect(
				ruleCheck((v) => v.has.length.lessThan(5).and.matches.pattern(/^b/), 'abc').failedMatchers
			).toEqual(['value (abc) matches pattern /^b/']);
			expect(
				ruleCheck((v) => v.is.not.empty().and.not.matches.pattern(/b/), 'abc').failedMatchers
			).toEqual(['value (abc) not matches pattern /b/']);
		});
	});

	it(`should combine with other rules`, () => {
		const ruleset = new Ruleset<string>();
		const value = ruleset.value();
		ruleset.add(value.has.length.lessThan(5), value.matches.pattern(/^a/));

		expect(ruleset.verify('abc').ok).toBe(true);
		expect(ruleset.verify('bcd').ok).toBe(false);
		expect(ruleset.verify('abcdef').ok).toBe(false);
	});

	it(`should give the same result every time for global and sticky patterns`, () => {
		for (const pattern of [/a/g, /a/y, /a/gy]) {
			const ruleset = new Ruleset<string>();
			ruleset.add(ruleset.value().matches.pattern(pattern));

			const outcomes = [1, 2, 3].map(() => ruleset.verify('a').ok);
			expect(outcomes).toEqual([true, true, true]);
		}
	});

	it(`should keep sticky patterns anchored at the start`, () => {
		expect(ruleOutcome((v) => v.matches.pattern(/b/y), 'ab')).toBe('fail');
		expect(ruleOutcome((v) => v.matches.pattern(/a/y), 'ab')).toBe('pass');
	});

	it(`should not change or depend on the caller's lastIndex`, () => {
		const pattern = /a/g;
		const ruleset = new Ruleset<string>();
		ruleset.add(ruleset.value().matches.pattern(pattern));

		pattern.lastIndex = 5;
		expect(ruleset.verify('a').ok).toBe(true);
		expect(pattern.lastIndex).toBe(5);
	});

	it(`should describe the pattern in failure messages`, () => {
		expect(ruleCheck((v) => v.matches.pattern(/^\d+$/g), 'ab').failedMatchers).toEqual([
			'value (ab) matches pattern /^\\d+$/g'
		]);
		expect(ruleCheck((v) => v.matches.not.pattern(/b/), 'ab').failedMatchers).toEqual([
			'value (ab) matches not pattern /b/'
		]);
	});

	it(`should work in schema field rules`, () => {
		const value = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'Address',
			fields: {zip: {types: 'string', rules: [value.must.match.pattern(/^\d{5}$/)]}}
		});

		expect(schema.verify({zip: '12345'}).ok).toBe(true);
		expect(schema.verify({zip: '1234'}).errorCode).toBe(
			schemaError('ruleset_fail:[Address.zip must match pattern /^\\d{5}$/]', 'Address.zip')
		);
	});
});
