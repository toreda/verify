import {Rule} from '../rule';
import {type Block} from '../block';
import {type Statement} from '../statement';
import {verifyCheck} from '../verify';
import {type VerifierFlags} from '../verifier/flags';
import {type ReportResult} from '../result';
import {verifierCheckReport} from '../verifier/check';
import {type StandardSchemaV1, standardVendor} from '../standard/schema';
import {valueTypeSupported} from '../value/is/type';
import {type MatcherTypeSpec} from '../matcher/factory';

/**
 * What a ruleset checks before its rules: a built-in type spec like `'string | null'`, or a type
 * guard.
 *
 * @category Rulesets
 */
export type RulesetBase = string | ((value: unknown) => boolean);

/**
 * Create the rule that checks a ruleset's base. Throws for an unsupported type spec or a base
 * that isn't a spec or a function.
 * @param base		Type spec or type guard.
 */
function mkBaseRule(base: unknown): Rule<unknown> {
	const value = new Rule<unknown>();
	let block: Block<Statement<unknown>>;

	if (typeof base === 'string') {
		if (!valueTypeSupported(base)) {
			throw new Error(`Ruleset base type '${base}' is not supported.`);
		}
		block = (value.is.type as MatcherTypeSpec<unknown>)(base as never);
	} else if (typeof base === 'function') {
		block = value.must.satisfy(base as (value: unknown) => boolean);
	} else {
		throw new Error('Ruleset base must be a type spec like "string", or a type guard function.');
	}

	const rule = new Rule<unknown>();
	rule.add(block.stmt);
	return rule;
}

/**
 * Reusable set of rules which verify a value. Create one with `Ruleset`.
 *
 * `ValueT` is the type of value the rules describe. Matchers which can't check that type are type
 * errors. `OutputT` is the type of `data` when every rule passes, and `InputT` is the Standard
 * Schema input type.
 *
 * @category Rulesets
 */
export class Ruleset<ValueT = unknown, OutputT = unknown, InputT = unknown> implements StandardSchemaV1<
	InputT,
	OutputT
> {
	public readonly rules: Rule<ValueT>[];
	/** Rule that checks the base type spec or type guard before the other rules, if there is one. */
	public readonly base: Rule<unknown> | null;
	public readonly '~standard': StandardSchemaV1.Props<InputT, OutputT>;

	constructor(base?: RulesetBase) {
		this.rules = [];
		this.base = base === undefined ? null : mkBaseRule(base);
		this.verify = this.verify.bind(this);
		this['~standard'] = {
			version: 1,
			vendor: standardVendor,
			validate: (value: unknown): StandardSchemaV1.Result<OutputT> => {
				const result = this.verify(value);
				if (result.ok) {
					return {value: result.data};
				}

				const messages = result.report.messages;
				return {
					issues: (messages.length > 0 ? messages : [result.errorCode]).map((message) => ({
						message: message
					}))
				};
			}
		};
	}

	/**
	 * Number of rules, not counting the base.
	 */
	public size(): number {
		return this.rules.length;
	}

	/**
	 * Add one rule made of the given statements. All of them must pass for the rule to pass.
	 * @param blocks		Statements, written as `value.is.greaterThan(0)` chains.
	 */
	public add(...blocks: Block<Statement<ValueT>>[]): boolean {
		const rule = new Rule<ValueT>();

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
	public addRule(rule: Rule<ValueT>): boolean {
		if (!rule) {
			return false;
		}

		this.rules.push(rule);

		return true;
	}

	/**
	 * Get the value object used to write rule statements.
	 */
	public value(): Rule<ValueT> {
		return new Rule<ValueT>();
	}

	/**
	 * Verify `value`. When the ruleset has a base, `value` must match it first: otherwise
	 * verification stops, the other rules don't run, and the report describes only the base.
	 * Then `value` is verified against every rule. `ok` is `true` only when all of them pass, and
	 * `data` is then `value`. `report` describes each rule's outcome either way, and
	 * `report.failedMatchers` describes each matcher that failed.
	 * @param value		Value to verify.
	 * @param flags		(optional) Flags like `maxFails`.
	 */
	public verify(value: unknown, flags?: VerifierFlags): ReportResult<OutputT> {
		if (this.base) {
			// `maxFails` and `maxErrors` don't apply to the base, so a value of another type is
			// never forgiven. Labels do.
			const baseCheck = verifyCheck<Rule<unknown>>({
				name: 'rules',
				collection: [this.base],
				value: value,
				flags: {...flags, maxFails: 0, maxErrors: 0}
			});

			if (baseCheck.errorCode || baseCheck.result.outcome !== 'pass') {
				return verifierCheckReport<OutputT>(baseCheck, value);
			}
		}

		const check = verifyCheck<Rule<ValueT>>({
			name: 'rules',
			collection: this.rules,
			value: value,
			flags: flags
		});

		return verifierCheckReport<OutputT>(check, value);
	}

	/**
	 * Remove all rules. The base is kept.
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
