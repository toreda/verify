import {Rule} from './rule';
import {Block} from './block';
import {Statement} from './statement';
import {type VerifierResult} from './verifier/result';
import {verify} from './verify';
import {type Verifier} from './verifier';
import {type VerifierFlags} from './verifier/flags';
import {type ReportResult} from './result';

/**
 * @category Rulesets
 */
export class Ruleset<InputT = unknown> implements Verifier {
	public readonly rules: Rule<InputT>[];

	constructor() {
		this.rules = [];
		this.bindListeners();
	}

	private bindListeners(): void {
		this.verify = this.verify.bind(this);
	}

	public size(): number {
		return this.rules.length;
	}

	public add(...blocks: Block<Statement<InputT>>[]): boolean {
		if (!Array.isArray(blocks)) {
			return false;
		}

		const rule = new Rule<InputT>();

		for (const block of blocks) {
			rule.add(block.stmt);
		}

		this.addRule(rule);
		return true;
	}

	/**
	 * Add rule to statements verify
	 * @param rule
	 * @returns
	 */
	public addRule(rule: Rule<InputT>): boolean {
		if (!rule) {
			return false;
		}

		this.rules.push(rule);

		return true;
	}

	/**
	 * Get value object used to create new rules.
	 */
	public value(): Rule<InputT> {
		return new Rule<InputT>();
	}

	public async verify(value: InputT | null, flags?: VerifierFlags): Promise<ReportResult<VerifierResult>> {
		return await verify<InputT, Rule<InputT>>({
			name: 'rules',
			collection: this.rules,
			value: value,
			flags: flags
		});
	}

	/**
	 * Reset internal properties and children to their starting states.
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
