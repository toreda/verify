
import {schemaVerifiedTag} from '../../is/schema/verified';

/**
 * Create an empty map for verified schema output. The map is tagged so
 * `isSchemaVerified` and output transforms recognize it as schema output.
 *
 * @category Schemas
 */
export function schemaVerifiedMk<ValueT = unknown>(): Map<string, ValueT> {
	const verified = new Map<string, ValueT>();

	// Not enumerable. The tag doesn't change how the map iterates or compares.
	Object.defineProperty(verified, schemaVerifiedTag, {value: true});

	return verified;
}
