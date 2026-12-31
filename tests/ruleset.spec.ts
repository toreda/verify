import {type VerifierCheck} from '../src/verifier/check';
import {Rule} from '../src/rule';
import {Ruleset} from '../src/ruleset';

describe('Ruleset', () => {
	let instance: Ruleset<string>;

	beforeAll(() => {
		instance = new Ruleset<string>();
	});

	beforeEach(() => {
		instance.reset();
	});

	describe('Constructor', () => {
		let ctorInstance: Ruleset<string>;

		beforeAll(() => {
			ctorInstance = new Ruleset<string>();
		});

		it(`should initialize rules to an empty array`, () => {
			expect(Array.isArray(ctorInstance.rules)).toBe(true);
			expect(ctorInstance.rules).toHaveLength(0);
		});
	});

	describe('Implementation', () => {
		describe('value()', () => {
			it(`should return a value object that can be used to create rules`, () => {
				const custom = new Ruleset<string>();
				const value = custom.value();

				expect(value).not.toBeUndefined();

				expect(custom.rules).toHaveLength(0);
				custom.add(value.must.be.an.array());
				expect(custom.rules).toHaveLength(1);
			});
		});

		describe('verify()', () => {
			it(`should return ok true when all rules pass`, () => {
				const custom = new Ruleset<number>();
				const value = custom.value();
				custom.add(value.is.greaterThan(0).and.is.lessThan(100));

				const result = custom.verify(55);
				expect(result.ok).toBe(true);
				expect(result.errorCode).toBe('');
				expect(result.report.outcome).toBe('pass');
			});

			it(`should return ok false when a rule fails`, () => {
				const custom = new Ruleset<number>();
				const value = custom.value();
				custom.add(value.is.greaterThan(0).and.is.lessThan(100));

				const result = custom.verify(500);
				expect(result.ok).toBe(false);
				expect(result.errorCode).toBe('rules_fail');
				expect(result.report.outcome).toBe('fail');
			});

			it(`should return ok false when any one of several rules fails`, () => {
				const custom = new Ruleset<number>();
				custom.add(custom.value().is.greaterThan(0));
				custom.add(custom.value().is.even());

				const result = custom.verify(5);
				expect(result.ok).toBe(false);
				expect(result.report.summary.counts.pass).toBe(1);
				expect(result.report.summary.counts.fail).toBe(1);
			});

			it(`should return ok true when fails are forgiven by maxFails`, () => {
				const custom = new Ruleset<number>();
				custom.add(custom.value().is.greaterThan(0));
				custom.add(custom.value().is.even());

				const result = custom.verify(5, {maxFails: 1});
				expect(result.ok).toBe(true);
				expect(result.report.outcome).toBe('pass');
				expect(result.report.summary.counts.forgivenFails).toBe(1);
			});

			it(`should return ok true for an empty ruleset`, () => {
				const custom = new Ruleset<number>();

				const result = custom.verify(5);
				expect(result.ok).toBe(true);
				expect(result.report.outcome).toBe('pass');
			});

			it(`should count a failed rule with a replaced check as a fail, not an error`, () => {
				class LoggedRule<InputT> extends Rule<InputT> {
					public override check(...args: Parameters<Rule<InputT>['check']>): VerifierCheck {
						return super.check(...args);
					}
				}

				const custom = new Ruleset<number>();
				const rule = new LoggedRule<number>();
				rule.add(rule.is.greaterThan(10).stmt);
				custom.addRule(rule);

				const failed = custom.verify(5);
				expect(failed.ok).toBe(false);
				expect(failed.report.outcome).toBe('fail');
				expect(failed.report.summary.counts.fail).toBe(1);
				expect(failed.report.summary.counts.error).toBe(0);

				const passed = custom.verify(50);
				expect(passed.ok).toBe(true);
				expect(passed.report.outcome).toBe('pass');
			});
		});
	});
});
