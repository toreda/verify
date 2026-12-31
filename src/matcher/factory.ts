
import {Rule} from '../rule';

/**
 *
 * @category Matcher Factory Functions
 */
export type MatcherFactory<InputT, BoundaryT = unknown, ReturnT = Rule<InputT>> = (
	...boundaries: BoundaryT[]
) => ReturnT;
