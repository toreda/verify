import {type VerifierFlags} from './flags';
import {type VerifierResult} from './result';
import {type ReportResult, reportResult} from '../result';

/**
 * Verification result without a result object. Creating one costs more than running a typical
 * matcher, so they are only created for results returned to callers.
 *
 * @category Verifiers
 */
export interface VerifierCheck {
	result: VerifierResult;
	/** Empty when verification finished without an exception. */
	errorCode: string;
}

/**
 * Verifier which can return its result without creating a result object.
 *
 * @category Verifiers
 */
export interface VerifierCheckable<ValueT = unknown> {
	check(value?: ValueT | null, flags?: VerifierFlags): Promise<VerifierCheck>;
	/** `false` when `verify` was replaced, e.g. by a subclass, and must be called instead of `check`. */
	canCheck(): boolean;
}

/**
 * Create the frozen result returned to callers from a check result. `ok` is `true` only when
 * the outcome is `pass`. When verification threw, `errorCode` has the reason. `data` always has
 * the report.
 * @param check
 *
 * @category Verifiers
 */
export function verifierCheckReport(check: VerifierCheck): ReportResult<VerifierResult> {
	return reportResult(check.result, !check.errorCode && check.result?.outcome === 'pass', check.errorCode);
}
