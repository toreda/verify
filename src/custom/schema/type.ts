
import {Schema} from '../../schema';
import {type SchemaData} from '../../schema/data';

/**
 * @category Schema Custom Types
 */
export type CustomSchemaType<DataT, InputT extends SchemaData<DataT | unknown>> = Schema<
	unknown,
	InputT,
	unknown
>;
