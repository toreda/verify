/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2026 Toreda, Inc.
 *
 *	Permission is hereby granted, free of charge, to any person obtaining a copy
 *	of this software and associated documentation files (the "Software"), to deal
 *	in the Software without restriction, including without limitation the rights
 *	to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *	copies of the Software, and to permit persons to whom the Software is
 *	furnished to do so, subject to the following conditions:

 * 	The above copyright notice and this permission notice shall be included in all
 * 	copies or substantial portions of the Software.
 *
 * 	THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *	IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *	FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * 	AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *	LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *	OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * 	SOFTWARE.
 *
 */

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
