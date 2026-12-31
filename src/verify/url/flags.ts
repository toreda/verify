import {type VerifierFlags} from '../../verifier/flags';

/**
 * Flags for `verifyUrl`.
 *
 * @category Verifiers
 */
export interface VerifyUrlFlags extends VerifierFlags {
	/**
	 * Schemes the URL may use, like `https` or `myapp` for deep links. Letter case and a
	 * trailing `:` are ignored, so `'HTTPS:'` and `'https'` are the same. Each must be a valid
	 * scheme name: a letter followed by letters, digits, `+`, `-`, or `.`.
	 *
	 * Allowing `javascript` or `data` lets URLs run scripts when used as links.
	 * @default ['http', 'https']
	 */
	schemes?: readonly string[];
}
