
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {isIpv4Addr} from '../../is/ipv4/addr';
import {type MatcherFactory} from '../factory';

/**
 *
 * @category Matcher Factory Functions
 */
export function matcherMkIpv4Addr<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, never, BlockLink<InputT>> {
	return (): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return isIpv4Addr(value);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'ipv4addr',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
