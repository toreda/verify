
import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {type SchemaFieldType} from '../../schema/field/type';
import {valueIsType, valueTypeSupported} from '../../value/is/type';
import {type MatcherFactory} from '../factory';

/**
 * Create matcher which determines if the chain value matches the named type. Unsupported
 * type names always fail, even with `not`.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkType<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, SchemaFieldType<InputT>, BlockLink<InputT>> {
	return (typeName: SchemaFieldType<InputT>): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return valueIsType(value, typeName as string);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'type',
			flags: init.flags,
			tracer: init.tracer,
			params: [typeName],
			argsValid: valueTypeSupported(typeName)
		});

		return link;
	};
}
