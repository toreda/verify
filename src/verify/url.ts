import {Codes} from '../codes';
import {Fate} from '@toreda/fate';
import {type VerifyUrlFlags} from './url/flags';

/**
 * Schemes used when flag `schemes` is not set.
 */
const defaultSchemes: readonly string[] = ['http', 'https'];

/**
 * Scheme name from RFC 3986: a letter followed by letters, digits, `+`, `-`, or `.`.
 */
const schemePattern = /^[a-z][a-z\d+.-]*$/i;

/**
 * Schemes the URL parser always gives a `//` authority, even when the input doesn't have one.
 * `https:example.com` would be read as `https://example.com`.
 */
const specialSchemes: ReadonlySet<string> = new Set(['http', 'https', 'ws', 'wss', 'ftp', 'file']);

/**
 * Special schemes which need a host. The URL parser skips extra slashes before the host, so
 * `https:///example.com` would be read as `https://example.com`. `file:///path` has no host.
 */
const hostSchemes: ReadonlySet<string> = new Set(['http', 'https', 'ws', 'wss', 'ftp']);

/**
 * The URL parser drops or encodes these instead of failing: whitespace, control characters,
 * and backslashes, which it reads as `/` in special scheme URLs.
 */
const badChars = /[\s\u0000-\u001f\u007f\\]/;

/**
 * Get the allowed schemes from flags in lowercase without a trailing `:`. Returns `null` when
 * the flag is set but isn't a non-empty array of valid scheme names.
 */
function allowedSchemes(flags?: VerifyUrlFlags): Set<string> | null {
	const schemes = flags?.schemes === undefined ? defaultSchemes : flags.schemes;

	if (!Array.isArray(schemes) || schemes.length === 0) {
		return null;
	}

	const result = new Set<string>();
	for (const scheme of schemes) {
		if (typeof scheme !== 'string') {
			return null;
		}

		const name = scheme.endsWith(':') ? scheme.slice(0, -1) : scheme;
		if (!schemePattern.test(name)) {
			return null;
		}

		result.add(name.toLowerCase());
	}

	return result;
}

/**
 * Verify Value is Url
 *
 * Check that `value` is an absolute URL using one of the allowed schemes. Only `http` and
 * `https` are allowed unless flag `schemes` is set, e.g. `{schemes: ['https', 'myapp']}` to
 * also allow deep links. Values are trimmed before they are checked unless flag `notrim` is
 * `true`, and `data` has the trimmed value.
 *
 * `http`, `https`, `ws`, `wss`, and `ftp` URLs need a host. URLs with other schemes, like
 * `mailto:a@example.com` or `myapp:open`, don't. URLs with `http`, `https`, `ws`, `wss`, `ftp`, or
 * `file` must have `//` after the scheme.
 *
 * Error codes:
 * * `missing` - `value` is `undefined` or `null`.
 * * `bad_format` - `value` is not a string, contains whitespace, control characters, or
 * backslashes, can't be parsed as an absolute URL, or is missing `//` or a host it needs.
 * * `unsupported_value` - the URL's scheme is not allowed.
 * * `too_short` / `too_long` - length is outside `flags.length`. The default length is
 * from 1 to 2048 characters.
 * * `bad_arg_format` - flag `schemes` is not a non-empty array of valid scheme names.
 *
 * @param value		Value to verify.
 * @param flags		Optional flags. Uses `schemes`, `length.min`, `length.max`, and `notrim`.
 *
 * @category Verifiers
 */
export function verifyUrl(value?: unknown, flags?: VerifyUrlFlags): Fate<string> {
	const fate = new Fate<string>();

	const schemes = allowedSchemes(flags);
	if (!schemes) {
		return fate.setErrorCode(Codes.badArgFormat());
	}

	const maxLen = typeof flags?.length?.max === 'number' ? flags.length.max : 2048;
	const minLen = typeof flags?.length?.min === 'number' ? flags.length.min : 1;

	if (value === undefined || value === null) {
		return fate.setErrorCode(Codes.missing());
	}

	if (typeof value !== 'string') {
		return fate.setErrorCode(Codes.badFormat());
	}

	const url = flags?.notrim === true ? value : value.trim();

	if (url.length > maxLen) {
		return fate.setErrorCode(Codes.tooLong());
	}

	if (url.length < minLen) {
		return fate.setErrorCode(Codes.tooShort());
	}

	if (badChars.test(url)) {
		return fate.setErrorCode(Codes.badFormat());
	}

	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return fate.setErrorCode(Codes.badFormat());
	}

	const scheme = parsed.protocol.slice(0, -1);

	if (!schemes.has(scheme)) {
		return fate.setErrorCode(Codes.unsupportedValue());
	}

	// The parser adds the `//` these schemes need, so check the input has it.
	if (specialSchemes.has(scheme) && !url.startsWith('//', parsed.protocol.length)) {
		return fate.setErrorCode(Codes.badFormat());
	}

	if (hostSchemes.has(scheme) && url.charAt(parsed.protocol.length + 2) === '/') {
		return fate.setErrorCode(Codes.badFormat());
	}

	fate.data = url;
	return fate.setSuccess(true);
}
