
import {type BlockInit} from '../../../block/init';
import {BlockLink} from '../../../block/link';
import {type Predicate} from '../../../predicate';
import {hasProperty, isPropertyKey} from '../../../has/property';
import {type MatcherFactory} from '../../factory';

/**
 * Create matcher which determines if the chain value has the named property, even when the
 * property's value is `undefined`.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkHaveProperty<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, string, BlockLink<InputT>> {
	return (right: string): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (o?: InputT | null): Promise<boolean> => {
			return hasProperty(o, right);
		};

		init.stmt.addMatcher({
			fn: func,
			name: init.name,
			flags: init.flags,
			tracer: init.tracer,
			params: [right],
			argsValid: isPropertyKey(right)
		});

		return link;
	};
}
