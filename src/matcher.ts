import {Rule} from './rule';

/**
 * Matcher Type
 *
 * Type signature for matcher functions.
 *
 * @category Matchers
 */
export type Matcher<InputT, ParamT = unknown> = (...params: ParamT[]) => Rule<InputT>;
