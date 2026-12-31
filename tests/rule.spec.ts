import {type ReportResult, reportResult} from '../src/result';
import {Rule} from '../src/rule';
import {Ruleset} from '../src/ruleset';
import {Statement} from '../src/statement';
import {type VerifierResult, verifierResult} from '../src/verifier/result';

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
			it(`should define block function '${method.name}'`, async () => {
				expect(instance).toHaveProperty(method.name);
			});
		}
	});

	describe('Standalone', () => {
		it(`should fail when a statement created from the rule fails`, async () => {
			const rule = new Rule<number>();
			rule.is.equalTo(5);

			expect((await rule.verify(999)).data?.outcome).toBe('fail');
			expect((await rule.verify(5)).data?.outcome).toBe('pass');
		});

		it(`should name the block used to create a statement in messages`, async () => {
			const rule = new Rule<number>();
			rule.does.contain.oneOf([1]);
			rule.is.equalTo(5);
			const result = await rule.verify(999);

			expect(result.data?.failedMatchers).toEqual([
				'value (999) [3 items] does contains oneOf 1',
				'value (999) [2 items] is === 5'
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

		it(`should not share statements between rules added from one value object`, async () => {
			const ruleset = new Ruleset<string[]>();
			const value = ruleset.value();
			ruleset.add(value.does.contain.oneOf(['a']));
			ruleset.add(value.does.contain.oneOf(['b']));
			const result = await ruleset.verify(['a']);

			expect(result.data?.failedMatchers).toEqual(['value [3 items] does contains oneOf b']);
		});

		it(`should not add the same statement twice`, () => {
			const rule = new Rule<number>();
			const stmt = new Statement<number>();
			rule.add(stmt);
			rule.add(stmt);

			expect(rule.statements).toHaveLength(1);
		});
	});

	describe('Overridden verify', () => {
		function failReport(): ReportResult<VerifierResult> {
			const data = verifierResult({name: 'custom'});
			data.outcome = 'fail';
			data.failedMatchers.push('custom');

			return reportResult(data, false);
		}

		it(`should call verify of a rule subclass`, async () => {
			class CustomRule extends Rule<number> {
				public async verify(): Promise<ReportResult<VerifierResult>> {
					return failReport();
				}
			}

			const ruleset = new Ruleset<number>();
			ruleset.addRule(new CustomRule());
			const result = await ruleset.verify(1);

			expect(result.data?.outcome).toBe('fail');
			expect(result.data?.failedMatchers).toEqual(['custom']);
		});

		it(`should call verify when it is replaced on an instance`, async () => {
			const rule = new Rule<number>();
			const spy = jest.spyOn(rule, 'verify').mockImplementation(async () => failReport());
			const ruleset = new Ruleset<number>();
			ruleset.addRule(rule);
			const result = await ruleset.verify(1);

			expect(spy).toHaveBeenCalledTimes(1);
			expect(result.data?.outcome).toBe('fail');
		});

		it(`should call verify of a statement subclass`, async () => {
			class CustomStatement extends Statement<number> {
				public async verify(): Promise<ReportResult<VerifierResult>> {
					return failReport();
				}
			}

			const rule = new Rule<number>();
			rule.add(new CustomStatement());

			expect((await rule.verify(1)).data?.outcome).toBe('fail');
		});
	});
});
