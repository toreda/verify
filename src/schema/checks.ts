import {isDataObject} from '../is/data/object';
import {unknownOption} from './options';

/**
 * A check of a schema's verified fields together, for rules no single field can express, like
 * two fields that must match or a start date before an end date.
 *
 * @example
 * ```typescript
 * const signup = new Schema({
 * 	name: 'Signup',
 * 	fields: {password: 'string', confirm: 'string'},
 * 	checks: [
 * 		{
 * 			name: 'passwords_match',
 * 			path: ['confirm'],
 * 			message: 'Passwords must match',
 * 			check: (data) => data.password === data.confirm
 * 		}
 * 	]
 * });
 * ```
 *
 * @category Schemas
 */
export interface SchemaCheck<DataT = Record<string, unknown>> {
	/** Names the check in its error code, like `passwords_match` in `check_failed:passwords_match`. */
	name: string;
	/**
	 * Returns `true` when the fields pass. Receives the verified fields, so every field has its
	 * type. Must be synchronous and return a boolean: a promise, another value, or an exception
	 * fails verification.
	 */
	check: (data: DataT) => boolean;
	/**
	 * Where the error is reported, as field names and array indexes from this schema's object,
	 * like `['confirm']`, so a form can show it at that field. Defaults to the object itself.
	 */
	path?: readonly (string | number)[];
	/** Message for the error, like `'Passwords must match'`. Defaults to `Invalid <name>`. */
	message?: string;
}

const checkOptions = ['name', 'check', 'path', 'message'] as const;

/**
 * Check a schema's `checks` and copy them, so later changes to the list don't change the schema.
 * @param schema		Schema name, for error messages.
 * @param checks		`checks` from schema init.
 * @throws Error when `checks` isn't a list, or a check is invalid.
 */
export function schemaChecksMk(schema: string, checks: unknown): SchemaCheck[] {
	if (checks === undefined || checks === null) {
		return [];
	}

	if (!Array.isArray(checks)) {
		throw new Error(`Schema '${schema}' checks must be a list of checks.`);
	}

	return checks.map((item: unknown, i) => {
		const prefix = `Schema '${schema}' check ${i}`;
		if (!isDataObject(item)) {
			throw new Error(`${prefix} must be an object with a name and a check function.`);
		}

		const unknown = unknownOption(item, checkOptions);
		if (unknown !== null) {
			throw new Error(
				`${prefix} has unknown option '${unknown}'. A check has 'name', 'check', 'path', and 'message'.`
			);
		}

		const {name, check, path, message} = item;
		if (typeof name !== 'string' || name === '') {
			throw new Error(`${prefix} has no name.`);
		}

		if (typeof check !== 'function') {
			throw new Error(`${prefix} '${name}' has no check function.`);
		}

		const validPath =
			path === undefined ||
			(Array.isArray(path) &&
				path.every((part) => typeof part === 'string' || typeof part === 'number'));
		if (!validPath) {
			throw new Error(`${prefix} '${name}' path must be a list of field names and array indexes.`);
		}

		if (message !== undefined && typeof message !== 'string') {
			throw new Error(`${prefix} '${name}' message must be a string.`);
		}

		return {
			name: name,
			check: check as SchemaCheck['check'],
			path: path === undefined ? [] : [...(path as (string | number)[])],
			message: message as string | undefined
		};
	});
}
