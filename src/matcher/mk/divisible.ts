
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {divisible} from '../../divisible';
import {isNumberFinite} from '../../is/number/finite';
import {type MatcherFactory} from '../factory';

/**
 * Factory function producing `divisible` matcher predicate functions used in ruleset chains.
 * @param			init
 *
 * @category Matcher Factory Functions
 */
export function matcherMkDivisible<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, number, BlockLink<InputT>> {
	return (by: number): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return divisible(value, by);
		};

		init.stmt.addMatcher({
			fn: func,
			name: init.name,
			flags: init.flags,
			tracer: init.tracer,
			params: [by],
			argsValid: isNumberFinite(by) && by !== 0
		});

		return link;
	};
}
