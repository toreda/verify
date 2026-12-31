
import {Statement} from '../statement';
import {Tracer} from '../tracer';
import {type BlockFlags} from './flags';

/**
 * @category Rule Blocks
 */
export interface BlockInit<InputT = unknown> {
	/**
	 * Statement
	 *
	 * Container for groups of connected blocks.
	 */
	stmt: Statement<InputT>;
	/**
	 * Flags
	 *
	 * (optional) flags that alter block behavior.
	 */
	flags?: BlockFlags;
	tracer: Tracer;
	/**
	 * Block Name
	 */
	name: string;
}
