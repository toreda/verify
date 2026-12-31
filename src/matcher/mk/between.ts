
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {between} from '../../between';
import {isNumberComparable} from '../../is/number/comparable';
import {type MatcherFactory} from '../factory';

/**
 * @param init
 *
 * @category Matcher Factory Functions
 */
export function matcherMkBetween<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, number, BlockLink<InputT>> {
	return (left: number, right: number): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return between(left, value, right);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'between',
			flags: init.flags,
			tracer: init.tracer,
			params: [left, right],
			argsValid: isNumberComparable(left) && isNumberComparable(right)
		});

		return link;
	};
}
