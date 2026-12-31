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
			it(`should return ok() true when all rules pass`, async () => {
				const custom = new Ruleset<number>();
				const value = custom.value();
				custom.add(value.is.greaterThan(0).and.is.lessThan(100));

				const result = await custom.verify(55);
				expect(result.ok()).toBe(true);
				expect(result.errorCode()).toBe('');
				expect(result.data?.outcome).toBe('pass');
			});

			it(`should return ok() false when a rule fails`, async () => {
				const custom = new Ruleset<number>();
				const value = custom.value();
				custom.add(value.is.greaterThan(0).and.is.lessThan(100));

				const result = await custom.verify(500);
				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe('');
				expect(result.data?.outcome).toBe('fail');
			});

			it(`should return ok() false when any one of several rules fails`, async () => {
				const custom = new Ruleset<number>();
				custom.add(custom.value().is.greaterThan(0));
				custom.add(custom.value().is.even());

				const result = await custom.verify(5);
				expect(result.ok()).toBe(false);
				expect(result.data?.summary.counts.pass).toBe(1);
				expect(result.data?.summary.counts.fail).toBe(1);
			});

			it(`should return ok() true when fails are forgiven by maxFails`, async () => {
				const custom = new Ruleset<number>();
				custom.add(custom.value().is.greaterThan(0));
				custom.add(custom.value().is.even());

				const result = await custom.verify(5, {maxFails: 1});
				expect(result.ok()).toBe(true);
				expect(result.data?.outcome).toBe('pass');
				expect(result.data?.summary.counts.forgivenFails).toBe(1);
			});

			it(`should return ok() true for an empty ruleset`, async () => {
				const custom = new Ruleset<number>();

				const result = await custom.verify(5);
				expect(result.ok()).toBe(true);
				expect(result.data?.outcome).toBe('pass');
			});

			it(`should count a failed rule with a replaced verify as a fail, not an error`, async () => {
				class LoggedRule<InputT> extends Rule<InputT> {
					public override async verify(...args: Parameters<Rule<InputT>['verify']>) {
						return super.verify(...args);
					}
				}

				const custom = new Ruleset<number>();
				const rule = new LoggedRule<number>();
				rule.add(rule.is.greaterThan(10).stmt);
				custom.addRule(rule);

				const failed = await custom.verify(5);
				expect(failed.ok()).toBe(false);
				expect(failed.data?.outcome).toBe('fail');
				expect(failed.data?.summary.counts.fail).toBe(1);
				expect(failed.data?.summary.counts.error).toBe(0);

				const passed = await custom.verify(50);
				expect(passed.ok()).toBe(true);
				expect(passed.data?.outcome).toBe('pass');
			});
		});
	});
});
