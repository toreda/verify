import {type BlockInit} from '../../../block/init';
import {BlockLink} from '../../../block/link';
import {type Predicate} from '../../../predicate';
import {collectionItems, isCollection} from '../../../collection';
import {type Primitive} from '@toreda/shared-types';
import {type MatcherFactory} from '../../factory';

/**
 * Create matcher which determines if the chain value, an array, `Set`, or `Map`, contains
 * every listed element. Passes when the list is empty. `Map` elements are its values.
 * `NaN` is excluded: a list containing `NaN` is an invalid argument, so the matcher always
 * fails, even with `not`. `NaN` elements in the value never match.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkAllOf<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, Primitive[], BlockLink<InputT>> {
	return (right: Primitive[]): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);
		// Created once so checks don't scan the list for each element.
		const listed = new Set<unknown>(Array.isArray(right) ? right : []);
		// NaN in the list is almost always a value that became NaN by mistake, so it's an invalid
		// argument. Use `is.NaN()` to check for NaN on purpose.
		const argsValid = Array.isArray(right) && !listed.has(NaN);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			if (listed.size === 0) {
				return true;
			}

			const missing = new Set<unknown>(listed);
			for (const item of collectionItems(value) ?? []) {
				if (missing.delete(item) && missing.size === 0) {
					return true;
				}
			}

			return false;
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'allOf',
			flags: init.flags,
			tracer: init.tracer,
			params: [right],
			argsValid: argsValid,
			supports: isCollection
		});

		return link;
	};
}
