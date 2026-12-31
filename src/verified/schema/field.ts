
/**
 * Arguments needed for schema verification.
 *
 * @category Schema Fields
 */
export type VerifiedSchemaField<DataT> =
	| DataT
	| DataT[]
	| Map<string, VerifiedSchemaField<DataT>>
	| Map<string, VerifiedSchemaField<DataT>>[]
	| undefined
	| unknown
	| null;
