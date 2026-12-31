
import {Constructor} from '@toreda/shared-types';
import {Block} from '../../block';
import {Statement} from '../../statement';
import {type BlockInit} from '../init';
import {type BlockWithMod, blockWithMod} from './mod';
import {type BlockFlags} from '../flags';

/**
 * Block wrapped with a `not` (negation) modifier.
 *
 * @category Rule Block Modifiers
 */
export type BlockWithNot<BlockT> = BlockWithMod<BlockT, 'not'>;

/**
 * Create a `not` modifier wrapped rule block.
 *
 * @category Rule Block Modifiers
 */
export function blockWithNot<InputT, BlockT extends Block<Statement<InputT>>>(
	block: Constructor<BlockT>,
	init: BlockInit<InputT>
): BlockWithNot<BlockT> {
	// Only modifies the `invertResult` flag.
	// Leaves other flags unmodified.
	const flags: BlockFlags = {
		...init.flags,
		invertResult: true
	};

	return blockWithMod<InputT, BlockT, 'not'>(block, init, flags, 'not');
}
