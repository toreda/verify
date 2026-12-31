
import {type BlockInit} from '../../../block/init';
import {BlockLink} from '../../../block/link';

import {type Predicate} from '../../../predicate';
import {type MatcherFactory} from '../../factory';
import {isHtml5Tag} from '../../../is/html5/tag';

/**
 *
 * @category Matcher Factory Functions
 */
export function matcherMkHtml5Tag<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, never, BlockLink<InputT>> {
	return () => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return isHtml5Tag(value);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'html5Tag',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
