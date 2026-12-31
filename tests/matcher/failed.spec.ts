import {MatcherCallable} from '../../src/matcher/callable';
import {Ruleset} from '../../src/ruleset';
import {Tracer} from '../../src/tracer';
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

	describe('matchers that throw', () => {
		function failedFor(thrown: unknown): string[] {
			const matcher = new MatcherCallable(1, {
				fn: () => {
					throw thrown;
				},
				name: 'check',
				tracer: new Tracer()
			});

			return matcher.check('a').result.failedMatchers;
		}

		it(`should add the exception's message to the failure message`, () => {
			expect(failedFor(new Error('boom'))).toEqual(['value (a) check (error: boom)']);
		});

		it(`should leave the reason out when the exception has no message`, () => {
			expect(failedFor(new Error(''))).toEqual(['value (a) check (error)']);
		});

		it(`should use a thrown string as the reason`, () => {
			expect(failedFor('bad input')).toEqual(['value (a) check (error: bad input)']);
		});

		it(`should name the type of other thrown values`, () => {
			expect(failedFor(42)).toEqual(['value (a) check (error: threw a non-Error value (number))']);
			expect(failedFor(null)).toEqual(['value (a) check (error: threw a non-Error value (null))']);
		});

		it(`should not add a reason when the matcher fails without throwing`, () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(5));

			expect(ruleset.verify(1).report.failedMatchers).toEqual(['value (1) is > 5']);
		});
	});

	describe('omitValues', () => {
		it(`should leave values out of failed matcher descriptions`, () => {
			const ruleset = new Ruleset<string>();
			ruleset.add(ruleset.value().has.length.greaterThan(20), ruleset.value().is.oneOf(['a']));
			const result = ruleset.verify('hunter2', {omitValues: true});

			expect(result.report.failedMatchers).toEqual(['value.length has > 20', 'value is oneOf a']);
		});

		it(`should keep values by default`, () => {
			const ruleset = new Ruleset<string>();
			ruleset.add(ruleset.value().is.oneOf(['a']));

			expect(ruleset.verify('hunter2').report.failedMatchers).toEqual(['value (hunter2) is oneOf a']);
		});

		it(`should keep labels and error reasons`, () => {
			const ruleset = new Ruleset<string>();
			ruleset.add(
				ruleset.value().must.satisfy(() => {
					throw new Error('boom');
				}, 'check')
			);
			const result = ruleset.verify('hunter2', {omitValues: true, valueLabel: 'pw'});

			expect(result.report.failedMatchers).toEqual(['pw must satisfy check (error: boom)']);
		});
	});
});
