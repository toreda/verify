import {BlockHave} from './block/have';
import {BlockIs} from './block/is';
import {BlockMust} from './block/must';
import {Statement} from './statement';
import {type BlockInit} from './block/init';
import {BlockMatch} from './block/match';
import {BlockContains} from './block/contains';
import {type VerifierResult} from './verifier/result';
import {verifyCheck} from './verify';
import {type VerifierCheck, type VerifierCheckable, verifierCheckReport} from './verifier/check';
import {type Resettable} from '@toreda/shared-types';
import {type BlockWithNot, blockWithNot} from './block/with/not';
import {BlockDoes} from './block/does';
import {type Verifier} from './verifier';
import {type VerifierFlags} from './verifier/flags';
import {Tracer} from './tracer';
import {type ReportResult} from './result';

/**
 * Base type for rule blocks.
 *
 * @category Rule Blocks
 */
export class Rule<InputT> implements Resettable, Verifier, VerifierCheckable<InputT> {
	public readonly statements: Statement<InputT>[];
	/** Set when `verify` is this class's own implementation. */
	private ownVerify?: Rule<InputT>['verify'];

	constructor() {
		this.statements = [];

		this.bindListeners();
	}

	// Each block getter starts a new statement in this rule. Blocks from separate accesses never
	// share matchers, so one rule object can be used to create any number of statements.

	public get does(): BlockWithNot<BlockDoes<InputT>> {
		return blockWithNot<InputT, BlockDoes<InputT>>(BlockDoes<InputT>, this.mkStatement('does'));
	}

	public get contains(): BlockWithNot<BlockContains<InputT>> {
		return blockWithNot<InputT, BlockContains<InputT>>(
			BlockContains<InputT>,
			this.mkStatement('contains')
		);
	}

	public get must(): BlockWithNot<BlockMust<InputT>> {
		return blockWithNot<InputT, BlockMust<InputT>>(BlockMust<InputT>, this.mkStatement('must'));
	}

	public get is(): BlockWithNot<BlockIs<InputT>> {
		return blockWithNot<InputT, BlockIs<InputT>>(BlockIs<InputT>, this.mkStatement('is'));
	}

	public get has(): BlockWithNot<BlockHave<InputT>> {
		return blockWithNot<InputT, BlockHave<InputT>>(BlockHave<InputT>, this.mkStatement('has'));
	}

	public get matches(): BlockWithNot<BlockMatch<InputT>> {
		return blockWithNot<InputT, BlockMatch<InputT>>(BlockMatch<InputT>, this.mkStatement('matches'));
	}

	/**
	 * Add a new statement to the rule and get the data needed to create its first block.
	 */
	private mkStatement(blockName: string): BlockInit<InputT> {
		const stmt = new Statement<InputT>();
		this.statements.push(stmt);

		return {
			stmt: stmt,
			tracer: new Tracer(),
			name: blockName
		};
	}

	private bindListeners(): void {
		this.add = this.add.bind(this);

		const isOwn = this.verify === Rule.prototype.verify;
		this.verify = this.verify.bind(this);
		if (isOwn) {
			this.ownVerify = this.verify;
		}
	}

	/**
	 * Add statement to rule which are tested when `rule.verify(...)` is invoked. All rule
	 * statements must pass for the rule to pass. Statements already in the rule are not added again.
	 * @param stmt
	 * @returns
	 */
	public add(stmt: Statement<InputT>): Rule<InputT> {
		if (!stmt || this.statements.includes(stmt)) {
			return this;
		}

		this.statements.push(stmt);

		return this;
	}

	public async verify(value: InputT | null, flags?: VerifierFlags): Promise<ReportResult<VerifierResult>> {
		return verifierCheckReport(await this.check(value, flags));
	}

	/**
	 * @internal
	 */
	public canCheck(): boolean {
		return this.ownVerify !== undefined && this.verify === this.ownVerify;
	}

	/**
	 * Same as `verify`, but returns the result without creating a result object.
	 * @internal
	 */
	public async check(value?: InputT | null, flags?: VerifierFlags): Promise<VerifierCheck> {
		return verifyCheck<InputT, Statement<InputT>>({
			collection: this.statements,
			name: 'rule',
			value: value as InputT | null,
			flags: flags
		});
	}

	public reset(): void {
		this.statements.length = 0;
	}
}
