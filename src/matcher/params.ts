
import {type Primitive} from '@toreda/shared-types';

/**
 * @category Numbers
 */
export type MatcherParams<BoundaryKeyT extends string, BoundaryT = Primitive> = Record<
	BoundaryKeyT,
	BoundaryT
>;
