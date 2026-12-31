/**
 * Optional flags that change verification rules. Default values are used when
 * no flag is set.
 *
 * @category Schemas
 */
export interface SchemaVerifyFlags {
	/**
	 * Maximum number of keys input data may contain before verification fails.
	 * All input keys count toward the maximum, including keys without a matching
	 * schema field. `0` disables the check.
	 */
	maxFieldCount?: number;
	/**
	 * Minimum number of schema fields that must be present in input data to pass
	 * verification. Only requires that matching fields are present, but doesn't
	 * require they pass verification. `0` disables the check.
	 *
	 * @example
	 * When `minFieldCount` = 1, data with < 1 matching fields will fail. A schema with only
	 * 4 fields (all optional) and `minFieldCount` = 1 requires that at least one matching
	 * field be present to pass verification.
	 */
	minFieldCount?: number;
	/**
	 * Whether `{}` fails verification immediately. Also applies to nested objects verified by
	 * child schemas.
	 */
	failOnEmptyInputObject?: boolean;
	/**
	 * Whether verification fails immediately when the schema has no fields. Also applies to
	 * child schemas.
	 */
	failOnEmptySchema?: boolean;
}
