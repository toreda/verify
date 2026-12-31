import {BlockHave} from './block/have';
import {BlockIs} from './block/is';
import {BlockMust} from './block/must';
import {Statement} from './statement';
import {type BlockInit} from './block/init';
import {BlockMatch} from './block/match';
import {BlockContains} from './block/contains';
import {verifyCheck} from './verify';
import {type VerifierCheck, verifierCheckReport} from './verifier/check';
import {type Resettable} from '@toreda/shared-types';
import {type BlockWithNot, blockWithNot} from './block/with/not';
import {BlockDoes} from './block/does';
import {type Verifier} from './verifier';
import {type VerifierFlags} from './verifier/flags';
import {Tracer} from './tracer';
import {type ReportResult} from './result';
import {type ForCollection, matcherFor} from './matcher/for';

/**
 * Starts rule statements. Get one from `ruleset.value()`, then write each statement as a
 * chain: `value.is.greaterThan(0).and.is.lessThan(100)`. All statements in a rule must pass.
 *
 * @category Rulesets
 */
export class Rule<InputT> implements Resettable, Verifier {
	public readonly statements: Statement<InputT>[];

	constructor() {
		this.statements = [];

		this.add = this.add.bind(this);
		this.verify = this.verify.bind(this);
	}

	// Each block getter starts a new statement in this rule. Blocks from separate accesses never
	// share matchers, so one rule object can be used to create any number of statements.

	public get does(): ForCollection<InputT, BlockWithNot<BlockDoes<InputT>>> {
		return matcherFor(
			blockWithNot<InputT, BlockDoes<InputT>>(BlockDoes<InputT>, this.mkStatement('does'))
		);
	}

	public get contains(): ForCollection<InputT, BlockWithNot<BlockContains<InputT>>> {
		return matcherFor(
			blockWithNot<InputT, BlockContains<InputT>>(BlockContains<InputT>, this.mkStatement('contains'))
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

	/**
	 * Add statement to rule which are tested when `rule.verify(...)` is invoked. All rule
	 * statements must pass for the rule to pass. Statements already in the rule are not added again.
	 * @param stmt
	 */
	public add(stmt: Statement<InputT>): Rule<InputT> {
		if (!stmt || this.statements.includes(stmt)) {
			return this;
		}

		this.statements.push(stmt);

		return this;
	}

	public verify(value: unknown, flags?: VerifierFlags): ReportResult<InputT> {
		return verifierCheckReport<InputT>(this.check(value, flags), value);
	}

	/**
	 * Same as `verify`, but returns the result without creating a result object.
	 * @internal
	 */
	public check(value: unknown, flags?: VerifierFlags): VerifierCheck {
		return verifyCheck<Statement<InputT>>({
			collection: this.statements,
			name: 'rule',
			value: value,
			flags: flags
		});
	}

	public reset(): void {
		this.statements.length = 0;
	}
}
