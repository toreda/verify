import {Block} from '../block';
import {
	matcherMkAllOf,
	matcherMkAtLeast,
	matcherMkAtMost,
	matcherMkExactly,
	matcherMkNoneOf,
	matcherMkOneOf
} from '../matcher/collection';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {type MatcherElement} from '../matcher/for';
import {type BlockInit} from './init';

/**
 * Matchers after `contains`, `must.contain`, and `does.contain`. They check the elements of an
 * array, `Set`, or `Map`, and fail for other values, even with `not`. `Map` elements are its
 * values.
 *
 * @category Rulesets
 */
export class BlockContains<InputT = unknown> extends Block<Statement<InputT>> {
	/** Contains exactly `n` elements. */
	public readonly exactly: MatcherFactory<InputT, [n: number]>;
	/** Contains at least `n` elements. */
	public readonly atLeast: MatcherFactory<InputT, [n: number]>;
	/** Contains at most `n` elements. */
	public readonly atMost: MatcherFactory<InputT, [n: number]>;
	/** Contains at least one listed element. */
	public readonly oneOf: MatcherFactory<InputT, [list: readonly MatcherElement<InputT>[]]>;
	/** Contains none of the listed elements. */
	public readonly noneOf: MatcherFactory<InputT, [list: readonly MatcherElement<InputT>[]]>;
	/** Contains every listed element. Passes for an empty list. */
	public readonly allOf: MatcherFactory<InputT, [list: readonly MatcherElement<InputT>[]]>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'contains',
				tracer: init.tracer,
				name: init.name
			},
			init.stmt
		);

		const next: BlockInit<InputT> = {...init, tracer: this.tracer};
		this.allOf = matcherMkAllOf(next);
		this.atLeast = matcherMkAtLeast(next);
		this.atMost = matcherMkAtMost(next);
		this.exactly = matcherMkExactly(next);
		this.noneOf = matcherMkNoneOf(next);
		this.oneOf = matcherMkOneOf(next);
	}
}
