
import {type SchemaData} from '../../schema/data';
import {type CustomSchemaTypes} from '../schema/types';
import {type CustomTypeVerifier} from '../type/verifier';
import {type LogLike} from '@toreda/shared-types';

/**
 * Arguments needed when constructing a new CustomTypes object.
 *
 * @category Schemas Custom Types
 */
export interface CustomTypesInit<DataT, InputT extends SchemaData<DataT>> {
	schemas?: CustomSchemaTypes<DataT, InputT>;
	verifiers?: Record<string, CustomTypeVerifier<DataT>> | null;
	base: LogLike;
}
