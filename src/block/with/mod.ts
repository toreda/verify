
import {type Constructor} from '@toreda/shared-types';
import {Block} from '../../block';
import {Statement} from '../../statement';
import {type BlockInit} from '../init';
import {type BlockFlags} from '../flags';

/**
 * Interface for modifiers which wrap a `BlockT` and inject `ModKeyT` property.
 *
 * @category Rule Block Modifiers
 */
export type BlockWithMod<BlockT, ModKeyT extends string> = BlockT & Record<ModKeyT, BlockT>;

/**
 * Create a modifier that changes flags for subsequent blocks, altering block behavior or output.
 * @param 		CTOR
 * @param 		init
 * @param 		modFlags
 * @param 		modKey
 *
 * @category Rule Block Modifiers
 */
export function blockWithMod<InputT, BlockT extends Block<Statement<InputT>>, ModKeyT extends string>(
	CTOR: Constructor<BlockT>,
	init: BlockInit<InputT>,
	modFlags: BlockFlags,
	modKey: ModKeyT
): BlockWithMod<BlockT, ModKeyT> {
	const o = new CTOR(init);

	const initMod: BlockInit<InputT> = {
		...init,
		flags: modFlags
	};

	// Created on first use because most statements never use the modifier.
	let modified: BlockT | undefined;
	Object.defineProperty(o, modKey, {
		configurable: true,
		enumerable: true,
		get: (): BlockT => {
			modified ??= new CTOR(initMod);
			return modified;
		}
	});

	return o as BlockWithMod<BlockT, ModKeyT>;
}
