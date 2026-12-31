
import {Block} from '../block';
import {Statement} from '../statement';
import {type BlockInit} from './init';
import {BlockContains} from './contains';

/**
 * Matchers following the `contain` or `contains` block in rule statements.
 *
 * @category Rule Blocks
 *
 * @example
 * ```ts
 * value.must.contain.atLeast('a');
 * ```
 *
 * ```ts
 * value.must.contain.oneOf(['a', 'b']);
 * ```
 */
export class BlockDoes<InputT = unknown> extends Block<Statement<InputT>> {
	/**
	 * Matches when input is an exact match.
	 */
	public readonly contain: BlockContains<InputT>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'contains',
				tracer: init.tracer,
				name: init.name
			},
			init.stmt
		);

		this.contain = new BlockContains<InputT>({
			...init,
			name: 'contain',
			tracer: this.tracer
		});
	}
}
