
import {Block} from '../block';
import {Statement} from '../statement';
import {BlockContains} from './contains';
import {BlockHave} from './have';
import {type BlockInit} from './init';
import {BlockIs} from './is';

/**
 * @category Rule Blocks
 */
export class BlockAnd<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly contain: BlockContains<InputT>;
	/**
	 * Alias for `contain`. Exists for cases where the singular `contain` is
	 * awkward or makes a statement confusing.
	 */
	public readonly contains: BlockContains<InputT>;
	public readonly is: BlockIs<InputT>;
	public readonly have: BlockHave<InputT>;
	/**
	 * Alias for `has` provided for cases where statement grammar is otherwise awkward.
	 */
	public readonly has: BlockHave<InputT>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				name: init.name,
				tracer: init.tracer,
				blockType: 'and'
			},
			init.stmt
		);
		this.is = new BlockIs<InputT>({
			...init,
			name: 'is',
			tracer: this.tracer
		});
		this.contain = new BlockContains<InputT>({
			...init,
			name: 'contain',
			tracer: this.tracer
		});
		this.contains = this.contain;
		this.have = new BlockHave<InputT>({
			...init,
			name: 'have',
			tracer: this.tracer
		});
		this.has = new BlockHave<InputT>({
			...init,
			name: 'has',
			tracer: this.tracer
		});
	}
}
