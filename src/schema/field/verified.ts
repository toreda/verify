
import {type SchemaVerified} from '../verified';

/**
 * Verified field data returned by schema verification.
 *
 * @category Schema Fields
 */
export type SchemaFieldVerified<DataT = unknown> =
	| DataT
	| SchemaVerified<DataT>
	| DataT[]
	| SchemaVerified<DataT>[]
	| null;
