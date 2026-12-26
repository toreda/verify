import {Ruleset} from '../../src/ruleset';
import {Statement} from '../../src/statement';
import {Tracer} from '../../src/tracer';
import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, RuleBuild, unknown, string];

describe('Or', () => {
	const cases: Case[] = [
		['first side', (v) => v.is.lessThan(0).or.is.greaterThan(10), -1, 'pass'],
		['second side', (v) => v.is.lessThan(0).or.is.greaterThan(10), 20, 'pass'],
		['neither side', (v) => v.is.lessThan(0).or.is.greaterThan(10), 5, 'fail'],
		[
			'and after or, first side',
			(v) => v.is.equalTo(1).or.is.greaterThan(5).and.is.lessThan(10),
			1,
			'pass'
		],
		[
			'and after or, second side',
			(v) => v.is.equalTo(1).or.is.greaterThan(5).and.is.lessThan(10),
			7,
			'pass'
		],
		[
			'and after or, half of second side',
			(v) => v.is.equalTo(1).or.is.greaterThan(5).and.is.lessThan(10),
			20,
			'fail'
		],
		[
			'and before or, first side',
			(v) => v.is.greaterThan(0).and.is.lessThan(5).or.is.equalTo(100),
			3,
			'pass'
		],
		[
			'and before or, second side',
			(v) => v.is.greaterThan(0).and.is.lessThan(5).or.is.equalTo(100),
			100,
			'pass'
		],
		[
			'and before or, neither side',
			(v) => v.is.greaterThan(0).and.is.lessThan(5).or.is.equalTo(100),
			50,
			'fail'
		],
		['three sides', (v) => v.is.equalTo(1).or.is.equalTo(2).or.is.equalTo(3), 3, 'pass'],
		['not after or', (v) => v.is.equalTo(1).or.not.is.equalTo(2), 3, 'pass'],
		['not after or, neither side', (v) => v.is.equalTo(1).or.not.is.equalTo(2), 2, 'fail'],
		['or.has', (v) => v.is.equalTo('x').or.has.length.greaterThan(3), 'abcd', 'pass'],
		['or.has, neither side', (v) => v.is.equalTo('x').or.has.length.greaterThan(3), 'ab', 'fail'],
		['or.contains', (v) => v.is.equalTo(null).or.contains.oneOf(['a']), ['a'], 'pass'],
		['or.contain', (v) => v.is.equalTo(null).or.contain.oneOf(['a']), null, 'pass'],
		['or.contains, neither side', (v) => v.is.equalTo(null).or.contains.oneOf(['a']), ['b'], 'fail']
	];

	it.each(cases)(`should check %s`, async (_name, build, input, expected) => {
		expect(await ruleOutcome(build, input)).toBe(expected);
	});

	it(`should report matchers from every side when no side passes`, async () => {
		const result = await ruleCheck((v) => v.is.lessThan(0).or.is.greaterThan(10), 5);

		expect(result?.failedMatchers).toEqual([
			'value (5) [2 items] is < 0',
			'value (5) [4 items] is < is > 10'
		]);
	});

	it(`should not report failed matchers when a side passes`, async () => {
		const result = await ruleCheck((v) => v.is.lessThan(0).or.is.greaterThan(10), 20);

		expect(result?.failedMatchers).toEqual([]);
	});

	describe('maxFails', () => {
		const build: RuleBuild = (v) => v.is.equalTo(1).and.is.equalTo(2).or.is.equalTo(3);

		it(`should use a side that passes without forgiven fails`, async () => {
			const result = await ruleCheck(build, 3, {maxFails: 1});

			expect(result?.outcome).toBe('pass');
			expect(result?.summary.counts.forgivenFails).toBe(0);
		});

		it(`should pass with forgiven fails when no side passes without them`, async () => {
			const result = await ruleCheck(build, 1, {maxFails: 1});

			expect(result?.outcome).toBe('pass');
			expect(result?.summary.counts.forgivenFails).toBe(1);
		});

		it(`should fail when every side has more fails than maxFails`, async () => {
			// Checked on the statement because rules forgive the failed statement again.
			const value = new Ruleset<number>().value();
			const link = value.is.equalTo(1).and.is.equalTo(2).or.is.equalTo(3).and.is.equalTo(4);
			const result = await link.stmt.verify(5, {maxFails: 1});

			expect(result.data?.outcome).toBe('fail');
			expect(result.data?.summary.counts.fail).toBe(4);
		});
	});

	describe('errors', () => {
		function mkStatement(
			first: () => Promise<boolean>,
			second: () => Promise<boolean>
		): Statement<number> {
			const stmt = new Statement<number>();
			stmt.addMatcher({fn: first, name: 'first', tracer: new Tracer()});
			stmt.addMatcher({fn: second, name: 'second', tracer: new Tracer(), flags: {op: 'or'}});

			return stmt;
		}

		const boom = async (): Promise<boolean> => {
			throw new Error('boom');
		};
		const pass = async (): Promise<boolean> => true;

		it(`should stop with an error when a side throws before a side that passes`, async () => {
			const second = jest.fn(pass);
			const result = await mkStatement(boom, second).verify(1);

			expect(result.data?.outcome).toBe('error');
			expect(second).not.toHaveBeenCalled();
		});

		it(`should pass when a side passes before a side that throws`, async () => {
			const result = await mkStatement(pass, boom).verify(1);

			expect(result.data?.outcome).toBe('pass');
		});
	});
});
