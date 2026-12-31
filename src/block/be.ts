import {BlockIs} from './is';
import {type BlockInit} from './init';

/**
 * Matchers after `must.be`. Same as `is`, so `must.be.lessThan(5)` and `is.lessThan(5)` are
 * the same.
 *
 * @category Rulesets
 */
export class BlockBe<InputT = unknown> extends BlockIs<InputT> {
	constructor(init: BlockInit<InputT>) {
		super(init, 'be');
	}
}
