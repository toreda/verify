import {type VerifierCheck} from '../src/verifier/check';
import {Rule} from '../src/rule';
import {Ruleset} from '../src/ruleset';
import {isPositiveInt} from '../src/is/positive/int';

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

	describe('Base', () => {
		it(`should have no base when created without one`, () => {
			expect(new Ruleset<string>().base).toBe(null);
		});

		it(`should fail values that don't match a base type spec, without running the other rules`, () => {
			const ruleset = new Ruleset('string');
			const predicate = jest.fn((v: unknown) => v !== 'x');
			ruleset.add(ruleset.value().has.length.lessThan(3), ruleset.value().must.satisfy(predicate));

			const result = ruleset.verify(['a']);

			expect(result.ok).toBe(false);
			expect(result.data).toBe(null);
			expect(result.errorCode).toBe('rules_fail');
			expect(result.report.messages).toEqual(['Must be of type string']);
			expect(predicate).not.toHaveBeenCalled();
		});

		it(`should run the other rules for values that match the base`, () => {
			const ruleset = new Ruleset('string');
			ruleset.add(ruleset.value().has.length.lessThan(3));

			expect(ruleset.verify('ab').ok).toBe(true);
			expect(ruleset.verify('ab').data).toBe('ab');
			expect(ruleset.verify('abcd').report.messages).toEqual(['Length must be less than 3']);
		});

		it(`should accept every member of a union base`, () => {
			const ruleset = new Ruleset('int | null');

			expect(ruleset.verify(null).ok).toBe(true);
			expect(ruleset.verify(4).ok).toBe(true);
			expect(ruleset.verify(4.5).ok).toBe(false);
			expect(ruleset.verify('4').ok).toBe(false);
		});

		it(`should check a type guard base`, () => {
			const ruleset = new Ruleset(isPositiveInt);
			ruleset.add(ruleset.value().is.lessThan(10));

			expect(ruleset.verify(5).ok).toBe(true);
			expect(ruleset.verify(0).report.messages).toEqual(['Must satisfy isPositiveInt']);
			expect(ruleset.verify(50).report.messages).toEqual(['Must be less than 10']);
		});

		it(`should fail with rules_error when a type guard base throws`, () => {
			const ruleset = new Ruleset((v: unknown): v is string => {
				throw new Error(`no ${typeof v}`);
			});

			expect(ruleset.verify('a').errorCode).toBe('rules_error');
		});

		it(`should never forgive a base failure with maxFails`, () => {
			const ruleset = new Ruleset('string');

			expect(ruleset.verify(5, {maxFails: 10}).ok).toBe(false);
		});

		it(`should only pass values that match the base when there are no other rules`, () => {
			const ruleset = new Ruleset('string');

			expect(ruleset.verify('a').ok).toBe(true);
			expect(ruleset.verify(1).ok).toBe(false);
		});

		it(`should use the base failure message in Standard Schema issues`, () => {
			const result = new Ruleset('string')['~standard'].validate(5);

			expect(result).toEqual({issues: [{message: 'Must be of type string'}]});
		});

		it(`should not count the base in size and keep it after reset`, () => {
			const ruleset = new Ruleset('string');
			ruleset.add(ruleset.value().has.length.lessThan(3));

			expect(ruleset.size()).toBe(1);
			ruleset.reset();
			expect(ruleset.size()).toBe(0);
			expect(ruleset.verify(1).ok).toBe(false);
		});

		it(`should throw for an unsupported base type spec`, () => {
			expect(() => new (Ruleset as any)('float')).toThrow(
				`Ruleset base type 'float' is not supported.`
			);
			expect(() => new (Ruleset as any)('string | ')).toThrow();
		});

		it(`should throw for a base that isn't a type spec or a function`, () => {
			expect(() => new (Ruleset as any)(5)).toThrow('Ruleset base must be');
			expect(() => new (Ruleset as any)(null)).toThrow('Ruleset base must be');
		});
	});
});
