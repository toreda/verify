
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';

import {type Predicate} from '../../predicate';
import {type MatcherFactory} from '../factory';
import {isInt} from '../../is/int';

/**
 *
 * @category Matcher Factory Functions
 */
export function matcherMkInt<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, never, BlockLink<InputT>> {
	return () => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return isInt(value);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'isInt',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
