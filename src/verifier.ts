import {type VerifierResult} from './verifier/result';
import {type VerifierFlags} from './verifier/flags';
import {type ReportResult} from './result';

/**
 * Interface implemented by objects that perform verification.
 *
 * @category Verifiers
 */
export interface Verifier<ValueT = unknown> {
	verify(value: ValueT | null, flags?: VerifierFlags): Promise<ReportResult<VerifierResult>>;
}
