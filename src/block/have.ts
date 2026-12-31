
import {Block} from '../block';
import {Statement} from '../statement';
import {type BlockInit} from './init';
import {BlockLength} from './length';

/**
 * @category Rule Blocks
 */
export class BlockHave<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly length: BlockLength<InputT>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'have',
				tracer: init.tracer,
				name: init.name
			},
			init.stmt
		);

		this.length = new BlockLength<InputT>({
			...init,
			name: 'length',
			tracer: init.tracer
		});
	}
}
