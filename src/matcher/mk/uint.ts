
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {isUInt} from '../../is/uint';
import {type MatcherFactory} from '../factory';

/**
 *
 * @category Matcher Factory Functions
 */
export function matcherMkUint<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, never, BlockLink<InputT>> {
	return (): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return isUInt(value);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'uint',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
