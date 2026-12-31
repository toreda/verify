import {Ruleset} from '../../../src/ruleset';
import {type Verifier} from '../../../src/verifier';
import {type VerifierCheck} from '../../../src/verifier/check';
import {verifierResult} from '../../../src/verifier/result';
import {verifyCheck} from '../../../src/verify';
import {type RuleBuild, ruleCheck} from '../../_util/rule/check';

const threeFails: RuleBuild = (v) => v.is.equalTo(1).and.is.equalTo(2).and.is.equalTo(3);

describe('maxFails', () => {
	it(`should fail by default when one matcher fails`, () => {
		const result = ruleCheck((v) => v.is.equalTo(1), 5);

		expect(result?.outcome).toBe('fail');
		expect(result?.summary.counts.failTotal).toBe(1);
	});

	it(`should count each failed matcher in a statement`, () => {
		const result = ruleCheck(threeFails, 5, {maxFails: 1});

		expect(result?.outcome).toBe('fail');
		expect(result?.summary.counts.failTotal).toBe(3);
		expect(result?.summary.counts.forgivenFails).toBe(0);
	});

	it(`should fail when failed matchers are 1 more than maxFails`, () => {
		expect(ruleCheck(threeFails, 5, {maxFails: 2})?.outcome).toBe('fail');
	});

	it(`should forgive every failed matcher when they are within maxFails`, () => {
		const result = ruleCheck(threeFails, 5, {maxFails: 3});

		expect(result?.outcome).toBe('pass');
		expect(result?.summary.counts.failTotal).toBe(3);
		expect(result?.summary.counts.forgivenFails).toBe(3);
		expect(result?.failedMatchers).toHaveLength(3);
	});

	it(`should count fails from every statement in a rule`, () => {
		const ruleset = new Ruleset<number>();
		const value = ruleset.value();
		ruleset.add(value.is.equalTo(1), value.is.equalTo(2));

		expect(ruleset.verify(5, {maxFails: 1}).report.outcome).toBe('fail');
		expect(ruleset.verify(5, {maxFails: 2}).report.outcome).toBe('pass');
	});

	it(`should count fails from every rule in a ruleset`, () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.equalTo(1));
		ruleset.add(ruleset.value().is.equalTo(2).and.is.equalTo(3));

		const strict = ruleset.verify(5, {maxFails: 2});
		expect(strict.report.outcome).toBe('fail');
		expect(strict.report.summary.counts.failTotal).toBe(3);

		const loose = ruleset.verify(5, {maxFails: 3});
		expect(loose.report.outcome).toBe('pass');
		expect(loose.report.summary.counts.forgivenFails).toBe(3);
	});

	it(`should not count fails from a passing rule's statements twice`, () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.equalTo(1));
		ruleset.add(ruleset.value().is.equalTo(5));
		const result = ruleset.verify(5, {maxFails: 1});

		expect(result.report.outcome).toBe('pass');
		expect(result.report.summary.counts.failTotal).toBe(1);
		expect(result.report.summary.counts.forgivenFails).toBe(1);
	});

	describe('or', () => {
		const build: RuleBuild = (v) => v.is.equalTo(1).and.is.equalTo(2).or.is.equalTo(3).and.is.equalTo(4);

		it(`should fail when every side has more fails than maxFails`, () => {
			const result = ruleCheck(build, 5, {maxFails: 1});

			expect(result?.outcome).toBe('fail');
			expect(result?.summary.counts.failTotal).toBe(2);
		});

		it(`should count only the fails of one side`, () => {
			const result = ruleCheck(build, 5, {maxFails: 2});

			expect(result?.outcome).toBe('pass');
			expect(result?.summary.counts.forgivenFails).toBe(2);
		});

		it(`should not count fails from a side which didn't pass`, () => {
			const result = ruleCheck(build, 3, {maxFails: 1});

			expect(result?.outcome).toBe('pass');
			expect(result?.summary.counts.failTotal).toBe(1);
		});
	});

	describe('custom verifiers', () => {
		const failing: Verifier = {
			check: (): VerifierCheck => {
				const result = verifierResult({name: 'custom'});
				result.outcome = 'fail';

				return {result: result, errorCode: ''};
			}
		};

		it(`should count a failed verifier without failTotal as 1 fail`, () => {
			const one = verifyCheck({name: 'x', collection: [failing], value: 1, flags: {maxFails: 1}});
			const two = verifyCheck({
				name: 'x',
				collection: [failing, failing],
				value: 1,
				flags: {maxFails: 1}
			});

			expect(one.result.outcome).toBe('pass');
			expect(two.result.outcome).toBe('fail');
			expect(two.result.summary.counts.failTotal).toBe(2);
		});
	});
});
