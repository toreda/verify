import {Rule} from './rule';
import {type Block} from './block';
import {type Statement} from './statement';
import {verifyCheck} from './verify';
import {type VerifierFlags} from './verifier/flags';
import {type ReportResult} from './result';
import {verifierCheckReport} from './verifier/check';
import {type StandardSchemaV1, standardVendor} from './standard/schema';

/**
 * Reusable set of rules which verify a value.
 *
 * `InputT` is the type of value the rules describe. Matchers which can't check that type, like
 * `greaterThan` for a `string`, are type errors. A value that passes every rule is returned as
 * `data`, typed as `InputT`. Rules decide what passes, so a rule like `is.type('number')`
 * makes sure the value really is an `InputT`.
 *
 * Also a Standard Schema, so it can be used with libraries that accept one.
 *
 * @category Rulesets
 *
 * @example
 * ```typescript
 * const ruleset = new Ruleset<number>();
 * const value = ruleset.value();
 * ruleset.add(value.is.greaterThan(0).and.is.lessThan(100));
 *
 * const result = ruleset.verify(input);
 * if (result.ok) {
 * 	use(result.data); // number
 * }
 * ```
 */
export class Ruleset<InputT = unknown> implements StandardSchemaV1<InputT, InputT> {
	public readonly rules: Rule<InputT>[];
	public readonly '~standard': StandardSchemaV1.Props<InputT, InputT>;

	constructor() {
		this.rules = [];
		this.verify = this.verify.bind(this);
		this['~standard'] = {
			version: 1,
			vendor: standardVendor,
			validate: (value: unknown): StandardSchemaV1.Result<InputT> => {
				const result = this.verify(value);
				if (result.ok) {
					return {value: result.data};
				}

				const messages = result.report.failedMatchers;
				return {
					issues: (messages.length > 0 ? messages : [result.errorCode]).map((message) => ({
						message: message
					}))
				};
			}
		};
	}

	/**
	 * Number of rules.
	 */
	public size(): number {
		return this.rules.length;
	}

	/**
	 * Add one rule made of the given statements. All of them must pass for the rule to pass.
	 * @param blocks		Statements, written as `value.is.greaterThan(0)` chains.
	 */
	public add(...blocks: Block<Statement<InputT>>[]): boolean {
		const rule = new Rule<InputT>();

		for (const block of blocks) {
			rule.add(block.stmt);
		}

		this.rules.push(rule);
		return true;
	}

	/**
	 * Add a rule. Returns `false` when `rule` is missing.
	 * @param rule
	 */
	public addRule(rule: Rule<InputT>): boolean {
		if (!rule) {
			return false;
		}

		this.rules.push(rule);

		return true;
	}

	/**
	 * Get the value object used to write rule statements.
	 */
	public value(): Rule<InputT> {
		return new Rule<InputT>();
	}

	/**
	 * Verify `value` against every rule. `ok` is `true` only when all rules pass, and `data` is
	 * then `value`. `report` describes each rule's outcome either way, and
	 * `report.failedMatchers` describes each matcher that failed.
	 * @param value		Value to verify.
	 * @param flags		(optional) Flags like `maxFails`.
	 */
	public verify(value: unknown, flags?: VerifierFlags): ReportResult<InputT> {
		const check = verifyCheck<Rule<InputT>>({
			name: 'rules',
			collection: this.rules,
			value: value,
			flags: flags
		});

		return verifierCheckReport<InputT>(check, value);
	}

	/**
	 * Remove all rules.
	 */
	public reset(): void {
		for (const rule of this.rules) {
			if (rule) {
				rule.reset();
			}
		}

		this.rules.length = 0;
	}
}
