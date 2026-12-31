
import {type SchemaData} from '../../schema/data';
import {type CustomSchemaTypes} from '../schema/types';
import {type CustomTypeVerifier} from '../type/verifier';

/**
 * @category Schema Custom Types
 */
export interface CustomTypesData<DataT, InputT extends SchemaData<DataT>> {
	schemas?: CustomSchemaTypes<DataT, InputT>;
	/** Custom type verifier functions keyed by custom type id. */
	verifiers?: Record<string, CustomTypeVerifier<DataT>> | null;
}
