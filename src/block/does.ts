import {Block} from '../block';
import {Statement} from '../statement';
import {type BlockInit} from './init';
import {BlockContains} from './contains';

/**
 * Blocks after `does`, like `does.contain` and `does.not.contain`.
 *
 * @category Rulesets
 */
export class BlockDoes<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly contain: BlockContains<InputT>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'does',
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
