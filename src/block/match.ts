import {Block} from '../block';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {type ForString, matcherFor} from '../matcher/for';
import {matcherMkAtLeastOneType, matcherMkPattern, matcherMkType} from '../matcher/value';
import {type TypeSpec} from '../type/name';
import {type BlockInit} from './init';

/**
 * Matchers after `must.match` and `matches`.
 *
 * @category Rulesets
 * @example
 * ```ts
 * value.matches.pattern(/^[a-z]+$/)
 * value.must.match.pattern(/^\d{5}$/)
 * value.matches.not.pattern(/\s/)
 * ```
 */
export class BlockMatch<InputT = unknown> extends Block<Statement<InputT>> {
	/** Value matches the type spec. */
	public readonly type: MatcherFactory<InputT, [spec: TypeSpec]>;
	/** Value matches at least one of the type specs. */
	public readonly atLeastOneType: MatcherFactory<InputT, [specs: readonly TypeSpec[]]>;
	/**
	 * Value is a string the regular expression matches. It matches anywhere in the string unless
	 * the pattern is anchored with `^` and `$`. Values that aren't strings fail, even with `not`.
	 */
	public readonly pattern: ForString<InputT, MatcherFactory<InputT, [pattern: RegExp]>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				tracer: init.tracer,
				blockType: 'match',
				name: init.name
			},
			init.stmt
		);

		const next: BlockInit<InputT> = {...init, tracer: this.tracer};
		this.type = matcherMkType(next);
		this.atLeastOneType = matcherMkAtLeastOneType(next);
		this.pattern = matcherFor(matcherMkPattern(next));
	}
}
