import {Rule} from '../src/rule';
import {Ruleset} from '../src/ruleset';
import {Statement} from '../src/statement';
import {type VerifierCheck} from '../src/verifier/check';
import {verifierResult} from '../src/verifier/result';

const STMT_METHODS = [
	{
		name: 'must'
	},
	{
		name: 'contains'
	},
	{
		name: 'is'
	},
	{
		name: 'has'
	},
	{
		name: 'matches'
	}
];

describe('Rule', () => {
	let instance: Rule<string>;

	beforeAll(() => {
		instance = new Rule<string>();
	});

	beforeEach(() => {});

	describe('Constructor', () => {});

	describe('Implementation', () => {
		for (const method of STMT_METHODS) {
			it(`should define block function '${method.name}'`, () => {
				expect(instance).toHaveProperty(method.name);
			});
		}
	});

	describe('Standalone', () => {
		it(`should fail when a statement created from the rule fails`, () => {
			const rule = new Rule<number>();
			rule.is.equalTo(5);

			expect(rule.verify(999).report.outcome).toBe('fail');
			expect(rule.verify(5).report.outcome).toBe('pass');
		});

		it(`should name the block used to create a statement in messages`, () => {
			const rule = new Rule<unknown>();
			rule.does.contain.oneOf([1]);
			rule.is.equalTo(5);
			const result = rule.verify(999);

			expect(result.report.failedMatchers).toEqual([
				'value (999) does contain oneOf 1',
				'value (999) is === 5'
			]);
		});
	});

	describe('Statements', () => {
		it(`should create a separate statement each time a block is accessed`, () => {
			const rule = new Rule<string[]>();
			const first = rule.does.contain.oneOf(['a']);
			const second = rule.does.contain.oneOf(['b']);

			expect(first.stmt).not.toBe(second.stmt);
			expect(rule.statements).toHaveLength(2);
			expect(rule.statements.map((stmt) => stmt.matchers.length)).toEqual([1, 1]);
		});

		it(`should not share statements between rules added from one value object`, () => {
			const ruleset = new Ruleset<string[]>();
			const value = ruleset.value();
			ruleset.add(value.does.contain.oneOf(['a']));
			ruleset.add(value.does.contain.oneOf(['b']));
			const result = ruleset.verify(['a']);

			expect(result.report.failedMatchers).toEqual(['value does contain oneOf b']);
		});

		it(`should not add the same statement twice`, () => {
			const rule = new Rule<number>();
			const stmt = new Statement<number>();
			rule.add(stmt);
			rule.add(stmt);

			expect(rule.statements).toHaveLength(1);
		});
	});

	describe('Overridden check', () => {
		function failCheck(): VerifierCheck {
			const result = verifierResult({name: 'custom'});
			result.outcome = 'fail';
			result.failedMatchers.push('custom');

			return {result: result, errorCode: ''};
		}

		it(`should call check of a rule subclass`, () => {
			class CustomRule extends Rule<number> {
				public check(): VerifierCheck {
					return failCheck();
				}
			}

			const ruleset = new Ruleset<number>();
			ruleset.addRule(new CustomRule());
			const result = ruleset.verify(1);

			expect(result.report.outcome).toBe('fail');
			expect(result.report.failedMatchers).toEqual(['custom']);
		});

		it(`should call check when it is replaced on an instance`, () => {
			const rule = new Rule<number>();
			const spy = jest.spyOn(rule, 'check').mockImplementation(() => failCheck());
			const ruleset = new Ruleset<number>();
			ruleset.addRule(rule);
			const result = ruleset.verify(1);

			expect(spy).toHaveBeenCalledTimes(1);
			expect(result.report.outcome).toBe('fail');
		});

		it(`should call check of a statement subclass`, () => {
			class CustomStatement extends Statement<number> {
				public check(): VerifierCheck {
					return failCheck();
				}
			}

			const rule = new Rule<number>();
			rule.add(new CustomStatement());

			expect(rule.verify(1).report.outcome).toBe('fail');
		});
	});
});
