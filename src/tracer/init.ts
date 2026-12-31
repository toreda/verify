
import {type Primitive} from '@toreda/shared-types';

/**
 * Tracer Init
 *
 * Optional arguments during Trace Path creation.
 *
 * @category Tracers
 */
export interface TracerInit {
	path?: string | string[];
	/**
	 * Path Separator
	 *
	 * (Optional) character used to join path elements when getting a
	 * tracer path. Uses default separator when not set. Only set if you need to
	 * override the default.
	 * @remarks
	 * See `defaults.ts` for the default tracer path separator.
	 */
	pathSeparator?: string;
	targetPropName?: string;
	targetObjName?: string;
	targetPropValue?: number | string | boolean | null;
	params?: Primitive[];
	value?: unknown;
}
