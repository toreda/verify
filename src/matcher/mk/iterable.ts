
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';

import {type Predicate} from '../../predicate';
import {type MatcherFactory} from '../factory';
import {isIterable} from '../../is/iterable';

/**
 * Expects a validation chain root node and returns an isIterable matcher node.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkIterable<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, string, BlockLink<InputT>> {
	return () => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (o?: InputT | null): Promise<boolean> => {
			return isIterable(o);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'iterable',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
