
import {Block} from '../block';
import {matcherMkEqual} from '../matcher/mk/equal';
import {matcherMkGreaterThan} from '../matcher/mk/greater/than';
import {matcherMkLessThan} from '../matcher/mk/less/than';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {BlockLink} from './link';
import {type BlockInit} from './init';

/**
 * Contains matcher predicates for length properties.
 *
 * @category Rule Blocks
 */
export class BlockLength<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly lessThan: MatcherFactory<InputT, number, BlockLink<InputT>>;
	public readonly greaterThan: MatcherFactory<InputT, number, BlockLink<InputT>>;
	public readonly equalTo: MatcherFactory<InputT, number, BlockLink<InputT>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				tracer: init.tracer,
				name: init.name,
				blockType: 'length'
			},
			init.stmt
		);

		// Matchers check the target property instead of the value itself. Set on a copy because
		// the provided tracer is shared with blocks that check the value.
		const tracer = init.tracer.withTargetProp('length');

		this.lessThan = matcherMkLessThan<InputT>({
			...init,
			name: '<',
			tracer: tracer
		});
		this.greaterThan = matcherMkGreaterThan<InputT>({...init, name: '>', tracer: tracer});
		this.equalTo = matcherMkEqual<InputT>({...init, name: '=', tracer: tracer});
	}
}
