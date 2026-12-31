
import {isIpv4Quads} from './quads';

/**
 * Determine if value is an IPv4 address. Whitespace around the address is ignored.
 * Addresses starting with 0 are rejected because they don't identify a host.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isIpv4Addr(value: unknown): value is string {
	if (typeof value !== 'string') {
		return false;
	}

	const addr = value.trim();

	return isIpv4Quads(addr) && !addr.startsWith('0.');
}
