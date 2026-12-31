
import {type SchemaData} from '../../schema/data';
import {type CustomSchemaType} from './type';
import {type SchemaId} from '../../schema/id';

/**
 *
 * @category Schema Custom Types
 */
export type CustomSchemaTypes<DataT, InputT extends SchemaData<unknown>> = Record<
	SchemaId,
	CustomSchemaType<DataT, InputT>
>;
