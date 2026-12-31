import {errorMkCode} from '../error/mk/code';

/**
 * Create a schema error code, e.g. `schemas:User.age|missing_field_value`.
 * @param code		Error code.
 * @param label		Path label, starting with the root schema's name.
 * @param extra		(optional) More path parts, e.g. the custom verifier that threw.
 */
export function schemaError(code: string, label: string, ...extra: string[]): string {
	return errorMkCode(code, 'schemas', [label, ...extra]);
}
