
/**
 * Base type required to verify any data object using a schema.
 *
 * @category Schemas
 */
export interface SchemaData<DataT> {
	[k: string]: DataT | DataT[] | SchemaData<DataT> | SchemaData<DataT>[] | null;
}
