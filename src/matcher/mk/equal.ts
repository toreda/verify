
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {equalTo} from '../../equal/to';
import {isNumberComparable} from '../../is/number/comparable';
import {matcherTarget} from '../target';
import {type MatcherFactory} from '../factory';

/**
 * Expects a validation chain root node and returns an equalTo matcher node.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkEqual<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, unknown, BlockLink<InputT>> {
	return (right: unknown): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);
		// Target properties like `length` are numbers, so they can only equal a number.
		const argsValid = init.tracer.targetPropName() === '' || isNumberComparable(right);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return equalTo(matcherTarget(init.tracer, value), right);
		};

		init.stmt.addMatcher({
			fn: func,
			name: '===',
			flags: init.flags,
			tracer: init.tracer,
			params: [right],
			argsValid: argsValid
		});

		return link;
	};
}
