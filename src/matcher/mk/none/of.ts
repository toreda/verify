
import {type BlockInit} from '../../../block/init';
import {BlockLink} from '../../../block/link';
import {type Predicate} from '../../../predicate';
import {type Collection, collectionItems, isCollection} from '../../../collection';
import {type Primitive} from '@toreda/shared-types';
import {type MatcherFactory} from '../../factory';

/**
 * Create matcher which determines if the chain value, an array, `Set`, or `Map`, contains
 * none of the listed elements. `Map` elements are its values.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkNoneOf<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, Primitive[], BlockLink<InputT>> {
	return (right: Primitive[]): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);
		const argsValid = Array.isArray(right);
		// Created once so checks don't scan the list for each element.
		const listed = new Set<unknown>(argsValid ? right : []);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			for (const item of collectionItems(value as Collection)) {
				if (listed.has(item)) {
					return false;
				}
			}

			return true;
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'noneOf',
			flags: init.flags,
			tracer: init.tracer,
			params: [right],
			argsValid: argsValid,
			supports: isCollection
		});

		return link;
	};
}
