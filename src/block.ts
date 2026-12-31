
import {type BlockBaseInit} from './block/base/init';
import {type BlockModType} from './block/mod/type';
import type {BlockType} from './block/type';
import {Tracer} from './tracer';

/**
 * Block<StatementT>
 *
 * Base type for rule blocks.
 * @typeParam 		StatementT - Type for statement holding or that will hold this block.
 *
 * @category Rule Blocks
 */
export abstract class Block<StatementT = unknown> {
	/**
	 * Block Type
	 */
	public readonly blockType: BlockType;
	/**
	 * Statement Container
	 */
	public readonly stmt: StatementT;
	public readonly tracer: Tracer;
	public readonly name: string;
	/**
	 * Modifier Type
	 *
	 * Modifier type applied to block output (if any).
	 *
	 * @defaultValue false
	 * @remarks "not" blocks invert block output.
	 */
	public readonly modType: BlockModType;

	constructor(init: BlockBaseInit, stmt: StatementT) {
		this.blockType = init.blockType;
		this.stmt = stmt;
		this.name = init.name;
		this.modType = init.modType !== undefined ? init.modType : 'none';
		this.tracer = init.tracer.child(init.name);
	}
}
