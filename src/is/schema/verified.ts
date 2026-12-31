
import {type SchemaVerified} from '../../schema/verified';

/**
 * Property key which tags maps created by `schemaVerifiedMk`. Registered globally so the
 * tag is recognized when more than one copy of the package is loaded.
 *
 * @category Schemas
 */
export const schemaVerifiedTag: unique symbol = Symbol.for('@toreda/verify:schemaVerified');

/**
 * Check whether `value` is verified schema output created by `schemaVerifiedMk`.
 *
 * @remarks
 * Tells verified schema output apart from a `Map` which is a verified field value,
 * e.g. the value of an `iterable` field.
 *
 * @param value
 *
 * @category Schemas
 */
export function isSchemaVerified<VerifiedT = unknown>(value: unknown): value is SchemaVerified<VerifiedT> {
	return value instanceof Map && (value as {[schemaVerifiedTag]?: unknown})[schemaVerifiedTag] === true;
}
