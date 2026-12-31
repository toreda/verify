
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {valueIsType, valueTypeSupported} from '../../value/is/type';
import {type MatcherFactory} from '../factory';

/**
 * Create matcher which determines if the chain value matches at least one of the named
 * types. Unsupported type names never match. With `not`, they make the matcher always fail.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkTypes<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, string[], BlockLink<InputT>> {
	return (typeNames: string[]): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);
		const isList = Array.isArray(typeNames);
		const supported = isList ? typeNames.filter((name) => valueTypeSupported(name)) : [];
		// Unknown names never match. Under `not` they would always pass, so they're invalid there.
		const argsValid =
			isList && (init.flags?.invertResult !== true || supported.length === typeNames.length);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return supported.some((name) => valueIsType(value, name));
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'atLeastOneType',
			flags: init.flags,
			tracer: init.tracer,
			params: [typeNames],
			argsValid: argsValid
		});

		return link;
	};
}
