import {Block} from '../block';
import {Statement} from '../statement';
import {BlockContains} from './contains';
import {BlockHave} from './have';
import {type BlockInit} from './init';
import {BlockIs} from './is';

/**
 * Links two or more validation chain statements to form a boolean expression.
 *
 * @category Rule Blocks
 */
export class BlockOr<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly contain: BlockContains<InputT>;
	/**
	 * Alias for `contain`. Exists for cases where the singular `contain` is
	 * awkward or makes a statement confusing.
	 */
	public readonly contains: BlockContains<InputT>;
	public readonly have: BlockHave<InputT>;
	/**
	 * Alias for `have` provided for cases where statement grammar is otherwise awkward.
	 */
	public readonly has: BlockHave<InputT>;
	public readonly is: BlockIs<InputT>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				tracer: init.tracer,
				blockType: 'or',
				name: init.name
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
