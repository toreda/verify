import {Block} from '../block';
import {Statement} from '../statement';
import {Tracer} from '../tracer';
import {BlockAnd} from './and';
import {type BlockInit} from './init';
import {BlockOr} from './or';
import {type BlockWithNot, blockWithNot} from './with/not';

/**
 * Link (Block)
 *
 * Connect 2 or more predicate statements where all matcher predicates must return
 * true for the entire statement to be true.
 * @example `has.length(1).and.is.type('string')
 *
 * @category Rule Blocks
 */
export class BlockLink<InputT = unknown> extends Block<Statement<InputT>> {
	// `and` & `or` are created on first use. Most links end a statement and never use them.
	private readonly init: BlockInit<InputT>;
	private andBlock?: BlockWithNot<BlockAnd<InputT>>;
	private orBlock?: BlockWithNot<BlockOr<InputT>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'link',
				name: init.name,
				tracer: init.tracer
			},
			init.stmt
		);

		this.init = init;
	}

	/**
	 * Injects `and` into a statement. Requires both the matcher before and immediately
	 * after the `and` to pass for the statement to `pass`.
	 */
	public get and(): BlockWithNot<BlockAnd<InputT>> {
		if (!this.andBlock) {
			this.andBlock = blockWithNot<InputT, BlockAnd<InputT>>(BlockAnd<InputT>, this.mkNext('and'));
		}

		return this.andBlock;
	}

	/**
	 * Injects `or` into a statement. Statement passes when the matchers before or the
	 * matchers after the `or` `pass`. Matchers joined by `and` are evaluated first.
	 */
	public get or(): BlockWithNot<BlockOr<InputT>> {
		if (!this.orBlock) {
			this.orBlock = blockWithNot<InputT, BlockOr<InputT>>(BlockOr<InputT>, this.mkNext('or'));
		}

		return this.orBlock;
	}

	private mkNext(op: 'and' | 'or'): BlockInit<InputT> {
		// `not` and target properties like `length` only apply to the matcher before the link.
		// The path starts over so failure messages describe only the matcher after the link,
		// e.g. `is < 100` and not `is > is < 100`.
		const tracer = this.init.tracer;
		return {
			...this.init,
			name: '',
			flags: {...this.init.flags, invertResult: false, op: op},
			tracer: new Tracer({targetObjName: tracer.targetObjName, pathSeparator: tracer.pathSeparator})
		};
	}
}
