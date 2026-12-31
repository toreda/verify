import {type Url} from '../brand';
import {verifyUrl} from '../verify/url';

/**
 * Determine if `value` is an absolute `http` or `https` URL, using the same rules as
 * `verifyUrl`. The value is checked as-is: surrounding whitespace makes it fail. Type guard for
 * `string`. Use `verifyUrl` with flag `schemes` to allow other schemes.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isUrl(value: unknown): value is Url {
	return verifyUrl(value, {notrim: true}).ok;
}
