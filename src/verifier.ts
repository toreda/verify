
import {Fate} from '@toreda/fate';
import {type VerifierResult} from './verifier/result';
import {type VerifierFlags} from './verifier/flags';

/**
 * Interface implemented by objects that perform verification.
 *
 * @category Verifiers
 */
export interface Verifier<ValueT = unknown> {
	verify(value: ValueT | null, flags?: VerifierFlags): Promise<Fate<VerifierResult>>;
}
