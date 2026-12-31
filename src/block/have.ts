import {Block} from '../block';
import {type ForLength, matcherFor} from '../matcher/for';
import {Statement} from '../statement';
import {type BlockInit} from './init';
import {BlockLength} from './length';

/**
 * Blocks after `has`.
 *
 * @category Rulesets
 */
export class BlockHave<InputT = unknown> extends Block<Statement<InputT>> {
	/** Matchers which check the value's `length`. */
	public readonly length: ForLength<InputT, BlockLength<InputT>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'have',
				tracer: init.tracer,
				name: init.name
			},
			init.stmt
		);

		this.length = matcherFor(
			new BlockLength<InputT>({
				...init,
				name: 'length',
				// The target label already names `length`, so matchers use this block's path
				// (`has` or `has not`) without adding `length`.
				tracer: this.tracer
			})
		);
	}
}
