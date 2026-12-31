
import {type BlockInit} from '../../../../../block/init';
import {BlockLink} from '../../../../../block/link';
import {type Predicate} from '../../../../../predicate';
import {hasProperty, isPropertyKey} from '../../../../../has/property';
import {valueIsType, valueTypeSupported} from '../../../../../value/is/type';
import {type MatcherFactory} from '../../../../factory';

/**
 * Create matcher which determines if the chain value has the named property, and the
 * property's value matches the named type.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkHavePropertyWithType<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, string, BlockLink<InputT>> {
	return (propName: string, type: string): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (o?: InputT | null): Promise<boolean> => {
			return (
				hasProperty(o, propName) && valueIsType((o as Record<PropertyKey, unknown>)[propName], type)
			);
		};

		init.stmt.addMatcher({
			fn: func,
			name: init.name,
			flags: init.flags,
			tracer: init.tracer,
			params: [propName, type],
			argsValid: isPropertyKey(propName) && valueTypeSupported(type)
		});

		return link;
	};
}
