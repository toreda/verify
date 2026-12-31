import {type ResultOk} from '../result';

/**
 * One reason a schema failed: `errorCode` says why, `message` says it in words, and `path` says
 * where, as field names and array indexes from the root, like `['tags', 1]`. `path` is empty
 * when the input itself failed.
 *
 * @category Schemas
 */
export interface SchemaError {
	/** Stable code for programs, like `schemas:User.age|field_does_not_support_value_type:string`. */
	readonly errorCode: string;
	/**
	 * Readable message, like `Expected an integer, received a string`, or the field's `message`
	 * when it has one. Messages never include the value, so they're safe to show and log.
	 */
	readonly message: string;
	readonly path: readonly (string | number)[];
}

/**
 * Failed schema result. `errors` has every error found: all of them when `allErrors` is set,
 * otherwise only the first. `errorCode` and `path` are the first error's.
 *
 * @category Schemas
 */
export interface SchemaResultFail {
	readonly ok: false;
	readonly data: null;
	readonly errorCode: string;
	readonly path: readonly (string | number)[];
	readonly errors: readonly SchemaError[];
}

/**
 * Result of `schema.verify`. Same as `Result`, plus `errors` when verification fails.
 *
 * @category Schemas
 */
export type SchemaResult<DataT> = ResultOk<DataT> | SchemaResultFail;

/**
 * Create a frozen schema error.
 * @internal
 */
export function schemaErrorMk(
	errorCode: string,
	path: readonly (string | number)[],
	message: string
): SchemaError {
	return Object.freeze({errorCode: errorCode, message: message, path: Object.freeze([...path])});
}

/**
 * Create a frozen failed schema result from the errors found, in the order found.
 * @internal
 */
export function schemaResultFail(errors: readonly SchemaError[]): SchemaResultFail {
	const first = errors[0] ?? schemaErrorMk('', [], '');

	return Object.freeze({
		ok: false,
		data: null,
		errorCode: first.errorCode,
		path: first.path,
		errors: Object.freeze([...errors])
	});
}
