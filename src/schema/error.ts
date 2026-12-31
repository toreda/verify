
import type {SchemaErrorCode} from './error/code';
import type {SchemaErrorEntity} from './error/entity';
import type {SchemaErrorPath} from './error/path';
import {errorMkCode} from '../error/mk/code';

/**
 * Create full error code string containing the originating entity and path from entity to
 * specific component, function, or property which produced the error.
 * @param 			code
 * @param 			entity
 * @param 			path
 *
 * @category Schema Errors
 */
export function schemaError(
	code: SchemaErrorCode,
	entity: SchemaErrorEntity,
	...path: SchemaErrorPath[]
): string {
	if (Array.isArray(path)) {
		path.unshift(entity);
	}

	return errorMkCode<SchemaErrorCode, SchemaErrorEntity, SchemaErrorPath>(code, 'schemas', path);
}
