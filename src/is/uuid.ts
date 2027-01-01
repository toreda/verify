import {type Uuid} from '../brand';

/** RFC 9562 UUID with a version from 1 to 8 and the RFC variant. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NIL = '00000000-0000-0000-0000-000000000000';
const MAX = 'ffffffff-ffff-ffff-ffff-ffffffffffff';

/**
 * Determine if `value` is a UUID as defined by RFC 9562: 32 hex digits in groups of 8, 4, 4, 4,
 * and 12, with a version from 1 to 8 and the RFC variant, or the nil or max UUID. Letter case is
 * ignored. Braces, URNs, and surrounding whitespace fail. Type guard for `Uuid`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isUuid(value: unknown): value is Uuid {
	if (typeof value !== 'string' || value.length !== 36) {
		return false;
	}

	const lower = value.toLowerCase();
	return lower === NIL || lower === MAX || UUID.test(value);
}
