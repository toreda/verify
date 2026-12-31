
/**
 * Options provided to a schema verifier at runtime that change verifier behavior.
 *
 * @category Schemas
 */
export interface SchemaOptions {
	/**
	 * Whether verification fails when input data contains keys without a matching
	 * schema field. Unknown keys are ignored when `false`. Defaults to `false`.
	 */
	strict?: boolean;
}
