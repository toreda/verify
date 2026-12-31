
import {type VerifiedSchemaField} from '../verified/schema/field';

/**
 * Verified schema data returned by a successful `schema.verify(...)` call.
 *
 * @category Schemas
 */
export type SchemaVerified<VerifiedT = unknown> = Map<string, VerifiedSchemaField<VerifiedT>>;
