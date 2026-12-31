
import {type BlockInit} from '../../../block/init';
import {BlockLink} from '../../../block/link';
import {type Predicate} from '../../../predicate';
import {positiveInteger} from '../../../positive/integer';
import {type MatcherFactory} from '../../factory';

/**
 * Creates a matcher node that checks if value is a positive integer.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkPositiveInteger<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, unknown, BlockLink<InputT>> {
	return (): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return positiveInteger(value);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'posInt()',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
