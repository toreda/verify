
import {type Primitive} from '@toreda/shared-types';

/**
 * Actions performed by the data structure being traced.
 *
 * @category Tracers
 */
export interface TracerAction {
	action: string;
	params: Primitive[];
}
