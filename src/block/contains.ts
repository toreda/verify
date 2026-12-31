
import {type Primitive} from '@toreda/shared-types';
import {Block} from '../block';
import {matcherMkAllOf} from '../matcher/mk/all/of';
import {matcherMkAtLeast} from '../matcher/mk/at/least';
import {matcherMkAtMost} from '../matcher/mk/at/most';
import {matcherMkExactly} from '../matcher/mk/exactly';
import {matcherMkNoneOf} from '../matcher/mk/none/of';
import {matcherMkOneOf} from '../matcher/mk/one/of';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {BlockLink} from './link';
import {type BlockInit} from './init';

/**
 * Matchers following the `contain` or `contains` block in rule statements.
 *
 * @category Rule Blocks
 *
 * @example
 * ```typescript
 * value.must.contain.atLeast('a');
 * ```
 *
 * ```typescript
 * value.must.contain.oneOf(['a', 'b']);
 * ```
 */
export class BlockContains<InputT = unknown> extends Block<Statement<InputT>> {
	/**
	 * Matches when input is an exact match.
	 */
	public readonly exactly: MatcherFactory<InputT, number, BlockLink<InputT>>;
	public readonly atLeast: MatcherFactory<InputT, number, BlockLink<InputT>>;
	public readonly atMost: MatcherFactory<InputT, number, BlockLink<InputT>>;
	public readonly oneOf: MatcherFactory<InputT, Primitive[], BlockLink<InputT>>;
	public readonly noneOf: MatcherFactory<InputT, Primitive[], BlockLink<InputT>>;
	public readonly allOf: MatcherFactory<InputT, Primitive[], BlockLink<InputT>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'contains',
				tracer: init.tracer,
				name: 'contains'
			},
			init.stmt
		);

		this.allOf = matcherMkAllOf<InputT>({
			...init,
			name: 'allOf',
			tracer: this.tracer
		});
		this.atLeast = matcherMkAtLeast<InputT>({
			...init,
			name: 'atLeast',
			tracer: this.tracer
		});
		this.atMost = matcherMkAtMost<InputT>({
			...init,
			name: 'atMost',
			tracer: this.tracer
		});
		this.exactly = matcherMkExactly<InputT>({
			...init,
			name: 'exactly',
			tracer: this.tracer
		});
		this.noneOf = matcherMkNoneOf<InputT>({
			...init,
			name: 'noneOf',
			tracer: this.tracer
		});
		this.oneOf = matcherMkOneOf<InputT>({
			...init,
			name: 'oneOf',
			tracer: this.tracer
		});
	}
}
