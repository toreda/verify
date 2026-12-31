
import {type BlockInit} from '../../../../../block/init';
import {BlockLink} from '../../../../../block/link';
import {type Predicate} from '../../../../../predicate';
import {greaterThanEqualTo} from '../../../../../greater/than/equal/to';
import {isNumberComparable} from '../../../../../is/number/comparable';
import {type MatcherFactory} from '../../../../factory';

/**
 * Create matcher for validation chain which determines if chain value is less
 * than or equal to target.
 * @param init
 *
 * @category Matcher Factory Functions
 */
export function matcherMkGreaterThanOrEqualTo<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, number, BlockLink<InputT>> {
	return (right: number): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return greaterThanEqualTo(value, right);
		};

		init.stmt.addMatcher({
			fn: func,
			name: '>=',
			flags: init.flags,
			tracer: init.tracer,
			params: [right],
			argsValid: isNumberComparable(right)
		});

		return link;
	};
}
