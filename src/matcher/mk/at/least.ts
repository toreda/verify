import {type BlockInit} from '../../../block/init';
import {BlockLink} from '../../../block/link';
import {type Predicate} from '../../../predicate';
import {collectionSize, isCollection} from '../../../collection';
import {isNumberComparable} from '../../../is/number/comparable';
import {type MatcherFactory} from '../../factory';

/**
 * Create matcher which determines if the chain value, an array, `Set`, or `Map`, contains
 * at least `right` elements.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkAtLeast<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, number, BlockLink<InputT>> {
	return (right: number): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			const size = collectionSize(value);
			return size !== null && size >= right;
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'atLeast',
			flags: init.flags,
			tracer: init.tracer,
			params: [right],
			argsValid: isNumberComparable(right),
			supports: isCollection
		});

		return link;
	};
}
