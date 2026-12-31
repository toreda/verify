import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {type MatcherFactory} from '../factory';

/**
 * Create matcher which determines if the chain value is `NaN`. Other matchers treat `NaN` as an
 * unusable value, so this is the way to check for `NaN` on purpose.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkNaN<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, never, BlockLink<InputT>> {
	return (): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return typeof value === 'number' && Number.isNaN(value);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'NaN',
			flags: init.flags,
			tracer: init.tracer
		});

		return link;
	};
}
