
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
	 * @remarks
	 * Useful in cases where a schema has multiple optional fields, but some number are
	 * needed to be valid.
	 *
	 * @example
	 * When `minFieldCount` = 1, data with < 1 matching fields will fail. A schema with only
	 * 4 fields (all optional) and `minFieldCount` = 1 requires that at least one matching
	 * field be present to pass verification.
	 */
	minFieldCount?: number;
	/**
	 * Fail Verification on Empty Input Object
	 *
	 * Whether calling schema.verify({}) causes verification to fail immediately.
	 * Also applies to nested objects verified by child schemas.
	 */
	failOnEmptyInputObject?: boolean;
	/**
	 * Fail Verification on Empty Schema
	 *
	 * Whether verification fails immediately when the schema has no fields.
	 * Also applies to child schemas.
	 */
	failOnEmptySchema?: boolean;
	/**
	 * Whether the schema's own name is left out of the tracer path. Used when the
	 * provided tracer already ends with the schema name.
	 */
	skipFirstTracerChild?: boolean;
}
