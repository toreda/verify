
import {Block} from '../block';
import {type MatcherFactory} from '../matcher/factory';
import {matcherMkArray} from '../matcher/mk/array';
import {matcherMkIpv4Addr} from '../matcher/mk/ipv4addr';
import {matcherMkIpv6Addr} from '../matcher/mk/ipv6addr';
import {matcherMkUint} from '../matcher/mk/uint';
import {Statement} from '../statement';
import {type BlockInit} from './init';
import {BlockLink} from './link';

/**
 * @category Rule Blocks
 */
export class BlockA<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly array: MatcherFactory<InputT, never, BlockLink<InputT>>;
	public readonly uint: MatcherFactory<InputT, never, BlockLink<InputT>>;
	public readonly ipv4addr: MatcherFactory<InputT, never, BlockLink<InputT>>;
	public readonly ipv6addr: MatcherFactory<InputT, never, BlockLink<InputT>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				name: init.name,
				blockType: 'a',
				tracer: init.tracer
			},
			init.stmt
		);

		this.array = matcherMkArray<InputT>(init);
		this.uint = matcherMkUint<InputT>(init);
		this.ipv4addr = matcherMkIpv4Addr<InputT>(init);
		this.ipv6addr = matcherMkIpv6Addr<InputT>(init);
	}
}
