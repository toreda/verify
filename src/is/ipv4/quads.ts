const QUAD = /^(0|[1-9]\d{0,2})$/;

/**
 * Determine if value is 4 decimal numbers from 0 to 255 separated by periods. Numbers
 * can't have leading zeros because some parsers read them as octal.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isIpv4Quads(value: unknown): value is string {
	if (typeof value !== 'string') {
		return false;
	}

	const quads = value.split('.');

	return quads.length === 4 && quads.every((quad) => QUAD.test(quad) && Number(quad) <= 255);
}
