import {Block} from '../block';
import {type ForCollection, matcherFor} from '../matcher/for';
import {Statement} from '../statement';
import {BlockContains} from './contains';
import {BlockHave} from './have';
import {type BlockInit} from './init';
import {BlockIs} from './is';
import {type BlockWithNot, blockWithNot} from './with/not';

/**
 * Blocks after `or`. The statement passes when the matchers before or after `or` pass. `and`
 * is evaluated first, so `a.or.b.and.c` is `a || (b && c)`.
 *
 * @category Rulesets
 */
export class BlockOr<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly is: BlockWithNot<BlockIs<InputT>>;
	public readonly has: BlockWithNot<BlockHave<InputT>>;
	public readonly have: BlockWithNot<BlockHave<InputT>>;
	public readonly contains: ForCollection<InputT, BlockWithNot<BlockContains<InputT>>>;
	public readonly contain: ForCollection<InputT, BlockWithNot<BlockContains<InputT>>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				name: init.name,
				tracer: init.tracer,
				blockType: 'or'
			},
			init.stmt
		);

		const next: BlockInit<InputT> = {...init, tracer: this.tracer};
		this.is = blockWithNot<InputT, BlockIs<InputT>>(BlockIs<InputT>, {...next, name: 'is'});
		this.has = blockWithNot<InputT, BlockHave<InputT>>(BlockHave<InputT>, {...next, name: 'has'});
		this.have = blockWithNot<InputT, BlockHave<InputT>>(BlockHave<InputT>, {...next, name: 'have'});
		this.contains = matcherFor(
			blockWithNot<InputT, BlockContains<InputT>>(BlockContains<InputT>, {...next, name: 'contains'})
		);
		this.contain = matcherFor(
			blockWithNot<InputT, BlockContains<InputT>>(BlockContains<InputT>, {...next, name: 'contain'})
		);
	}
}
