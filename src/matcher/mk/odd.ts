
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {odd} from '../../odd';
import {type MatcherFactory} from '../factory';

/**
 * Expects a validation chain root node and returns an 'odd' predicate function.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkOdd<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, unknown, BlockLink<InputT>> {
	return (): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return odd(value);
		};

		init.stmt.addMatcher({
			fn: func,
			name: '%2!==0',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
