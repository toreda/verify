
import {BlockLink} from '../../block/link';
import {empty} from '../../empty';
import {type MatcherFactory} from '../factory';
import {type Predicate} from '../../predicate';
import {type BlockInit} from '../../block/init';
import {matcherTarget} from '../target';

/**
 * @param			init
 *
 * @category Matcher Factory Functions
 */
export function matcherMkEmpty<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, unknown | unknown[], BlockLink<InputT>> {
	return () => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT | InputT[]> = async (
			value?: InputT | InputT[] | null
		): Promise<boolean> => {
			const target = matcherTarget(init.tracer, value);

			return empty(target);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'empty',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
