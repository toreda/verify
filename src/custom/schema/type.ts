import {Schema} from '../../schema';
import {type SchemaData} from '../../schema/data';

/**
 * Schema registered as a custom type. Child schemas verify their own data type, which is
 * usually not the parent schema's, so any schema is accepted. `DataT` and `InputT` are kept
 * for compatibility and don't restrict the schema.
 *
 * @category Schema Custom Types
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type CustomSchemaType<DataT, InputT extends SchemaData<DataT | unknown>> = Schema<
	unknown,
	// Schema is invariant in its input type, so only `any` accepts every child schema.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	any,
	unknown
>;
