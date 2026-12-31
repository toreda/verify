
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {isTruthy} from '../../is/truthy';
import {type MatcherFactory} from '../factory';

/**
 * Create matcher which determines if the chain value is truthy.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkTruthy<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, string, BlockLink<InputT>> {
	return (): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (o?: InputT | null): Promise<boolean> => {
			return isTruthy(o);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'truthy',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
