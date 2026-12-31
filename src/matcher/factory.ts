import {type BlockLink} from '../block/link';

/**
 * Matcher function in a rule chain. Adds its matcher to the statement and returns a link,
 * which continues the chain with `and` or `or`.
 *
 * @category Rulesets
 */
export type MatcherFactory<InputT, ArgsT extends unknown[] = []> = (...args: ArgsT) => BlockLink<InputT>;
