
import {type SchemaData} from '../schema/data';
import {type CustomSchemaType} from './schema/type';
import {type CustomTypeVerifier} from './type/verifier';

/**
 * Data for a single registered schema or verifier.
 *
 * @category Schema Custom Types
 */
export type CustomType<DataT, InputT extends SchemaData<DataT>> =
	| CustomSchemaType<DataT, InputT>
	| CustomTypeVerifier<DataT>;
