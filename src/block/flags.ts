
import {type Primitive} from '@toreda/shared-types';

/**
 * (optional) Flags used when creating a block.
 *
 * @category Rule Blocks
 */
export interface BlockFlags {
	/**
	 * Invert Block Result
	 *
	 * Invert the node's matcher predicate result before it's returned.
	 */
	invertResult?: boolean;
	/**
	 * Operator
	 *
	 * How the matcher is joined to the one before it, either `and` or `or`.
	 */
	op?: string;
	[k: string]: Primitive;
}
