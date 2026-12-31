import {type VerifierCheck} from './verifier/check';
import {type VerifierFlags} from './verifier/flags';

/**
 * Item in a verified collection: a rule, statement, or matcher.
 *
 * @category Verifiers
 */
export interface Verifier {
	check(value: unknown, flags?: VerifierFlags): VerifierCheck;
}
