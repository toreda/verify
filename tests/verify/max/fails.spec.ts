import {type ReportResult, reportResult} from '../../../src/result';
import {Ruleset} from '../../../src/ruleset';
import {type Verifier} from '../../../src/verifier';
import {type VerifierResult, verifierResult} from '../../../src/verifier/result';
import {verify} from '../../../src/verify';
import {type RuleBuild, ruleCheck} from '../../_util/rule/check';

const threeFails: RuleBuild = (v) => v.is.equalTo(1).and.is.equalTo(2).and.is.equalTo(3);

describe('maxFails', () => {
	it(`should fail by default when one matcher fails`, async () => {
		const result = await ruleCheck((v) => v.is.equalTo(1), 5);

		expect(result?.outcome).toBe('fail');
		expect(result?.summary.counts.failTotal).toBe(1);
	});

	it(`should count each failed matcher in a statement`, async () => {
		const result = await ruleCheck(threeFails, 5, {maxFails: 1});

		expect(result?.outcome).toBe('fail');
		expect(result?.summary.counts.failTotal).toBe(3);
		expect(result?.summary.counts.forgivenFails).toBe(0);
	});

	it(`should fail when failed matchers are 1 more than maxFails`, async () => {
		expect((await ruleCheck(threeFails, 5, {maxFails: 2}))?.outcome).toBe('fail');
	});

	it(`should forgive every failed matcher when they are within maxFails`, async () => {
		const result = await ruleCheck(threeFails, 5, {maxFails: 3});

		expect(result?.outcome).toBe('pass');
		expect(result?.summary.counts.failTotal).toBe(3);
		expect(result?.summary.counts.forgivenFails).toBe(3);
		expect(result?.failedMatchers).toHaveLength(3);
	});

	it(`should count fails from every statement in a rule`, async () => {
		const ruleset = new Ruleset<number>();
		const value = ruleset.value();
		ruleset.add(value.is.equalTo(1), value.is.equalTo(2));

		expect((await ruleset.verify(5, {maxFails: 1})).data?.outcome).toBe('fail');
		expect((await ruleset.verify(5, {maxFails: 2})).data?.outcome).toBe('pass');
	});

	it(`should count fails from every rule in a ruleset`, async () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.equalTo(1));
		ruleset.add(ruleset.value().is.equalTo(2).and.is.equalTo(3));

		const strict = await ruleset.verify(5, {maxFails: 2});
		expect(strict.data?.outcome).toBe('fail');
		expect(strict.data?.summary.counts.failTotal).toBe(3);

		const loose = await ruleset.verify(5, {maxFails: 3});
		expect(loose.data?.outcome).toBe('pass');
		expect(loose.data?.summary.counts.forgivenFails).toBe(3);
	});

	it(`should not count fails from a passing rule's statements twice`, async () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.equalTo(1));
		ruleset.add(ruleset.value().is.equalTo(5));
		const result = await ruleset.verify(5, {maxFails: 1});

		expect(result.data?.outcome).toBe('pass');
		expect(result.data?.summary.counts.failTotal).toBe(1);
		expect(result.data?.summary.counts.forgivenFails).toBe(1);
	});

	describe('or', () => {
		const build: RuleBuild = (v) => v.is.equalTo(1).and.is.equalTo(2).or.is.equalTo(3).and.is.equalTo(4);

		it(`should fail when every side has more fails than maxFails`, async () => {
			const result = await ruleCheck(build, 5, {maxFails: 1});

			expect(result?.outcome).toBe('fail');
			expect(result?.summary.counts.failTotal).toBe(2);
		});

		it(`should count only the fails of one side`, async () => {
			const result = await ruleCheck(build, 5, {maxFails: 2});

			expect(result?.outcome).toBe('pass');
			expect(result?.summary.counts.forgivenFails).toBe(2);
		});

		it(`should not count fails from a side which didn't pass`, async () => {
			const result = await ruleCheck(build, 3, {maxFails: 1});

			expect(result?.outcome).toBe('pass');
			expect(result?.summary.counts.failTotal).toBe(1);
		});
	});

	describe('custom verifiers', () => {
		const failing: Verifier<number> = {
			verify: async (): Promise<ReportResult<VerifierResult>> => {
				const data = verifierResult({name: 'custom'});
				data.outcome = 'fail';

				return reportResult(data, false);
			}
		};

		it(`should count a failed verifier without failTotal as 1 fail`, async () => {
			const one = await verify({name: 'x', collection: [failing], value: 1, flags: {maxFails: 1}});
			const two = await verify({
				name: 'x',
				collection: [failing, failing],
				value: 1,
				flags: {maxFails: 1}
			});

			expect(one.data?.outcome).toBe('pass');
			expect(two.data?.outcome).toBe('fail');
			expect(two.data?.summary.counts.failTotal).toBe(2);
		});
	});
});
