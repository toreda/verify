import {type Email} from '../brand';

/**
 * Valid email address, as defined by the HTML standard for `<input type="email">`: the same
 * rules browsers use. Deliberately simpler than RFC 5322, which allows forms like quoted local
 * parts that few systems accept.
 */
const LOCAL = "[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+";
/** Domain label: up to 63 letters, digits, and hyphens, not starting or ending with a hyphen. */
const LABEL = '[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?';
const EMAIL = new RegExp(`^${LOCAL}@${LABEL}(?:\\.${LABEL})*$`);

/**
 * Determine if `value` is an email address, using the rules browsers use for
 * `<input type="email">`, with at most 64 characters before the `@` and 254 in all, the
 * limits email servers accept. Domains without a dot, like `localhost`, pass. Surrounding
 * whitespace fails, and names aren't converted, so international domains must be in their
 * ASCII `xn--` form. Type guard for `Email`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isEmail(value: unknown): value is Email {
	if (typeof value !== 'string' || value.length > 254) {
		return false;
	}

	const at = value.indexOf('@');
	return at > 0 && at <= 64 && EMAIL.test(value);
}
