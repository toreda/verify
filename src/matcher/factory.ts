import {type BlockLink} from '../block/link';
import {type TypeSpec} from '../type/name';
import {type TypeUnionCheck, type TypeUnionSpec} from '../type/union';

/**
 * Matcher function in a rule chain. Adds its matcher to the statement and returns a link,
 * which continues the chain with `and` or `or`.
 *
 * @category Rulesets
 */
export type MatcherFactory<InputT, ArgsT extends unknown[] = []> = (...args: ArgsT) => BlockLink<InputT>;

/**
 * Matcher that takes a type spec, like `'string'`, or a union of type specs, like
 * `'string | null'`, after the arguments in `BeforeT`. Every member of a union is checked at
 * compile time.
 *
 * @category Rulesets
 */
export interface MatcherTypeSpec<InputT, BeforeT extends unknown[] = []> {
	(...args: [...BeforeT, spec: TypeSpec]): BlockLink<InputT>;
	<const SpecT extends TypeUnionSpec>(
		...args: [...BeforeT, spec: SpecT & TypeUnionCheck<SpecT>]
	): BlockLink<InputT>;
}
