import {Ruleset} from '../../src/ruleset';
import {type VerifierCheck} from '../../src/verifier/check';
import {verifierResult} from '../../src/verifier/result';
import {verifyCheck} from '../../src/verify';

describe('Failed matchers', () => {
	it(`should fail when a rule rejects a symbol value`, () => {
		const ruleset = new Ruleset<unknown>();
		ruleset.add(ruleset.value().must.be.greaterThan(5));
		const result = ruleset.verify(Symbol('s'));

		expect(result.report.outcome).toBe('fail');
		expect(result.report.failedMatchers).toEqual(['value (Symbol(s)) must be > 5']);
	});

	it(`should describe each value when one ruleset verifies many values`, () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().must.be.greaterThan(5));
		const results = [1, 2, 3].map((value) => ruleset.verify(value, {valueLabel: `v${value}`}));

		expect(results.map((result) => result.report.failedMatchers)).toEqual([
			['v1 (1) must be > 5'],
			['v2 (2) must be > 5'],
			['v3 (3) must be > 5']
		]);
	});

	it(`should only include each matcher's own params in chained rules`, () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.greaterThan(5).and.is.lessThan(1));
		const result = ruleset.verify(3);

		expect(result.report.failedMatchers).toEqual(['value (3) is > 5', 'value (3) is < 1']);
	});

	it(`should not pass when a sub-verifier fails without counting an error`, () => {
		const item = {
			check: (): VerifierCheck => {
				return {result: verifierResult({name: 'item'}), errorCode: 'executor_exception:test'};
			}
		};
		const check = verifyCheck({name: 'items', collection: [item], value: 1});

		expect(check.result.outcome).toBe('error');
		expect(check.result.summary.counts.error).toBe(1);
	});
});
