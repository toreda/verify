
import {Fate} from '@toreda/fate';
import {type VerifierFlags} from './flags';
import {type VerifierResult} from './result';

/**
 * Verification result without a `Fate`. Creating a `Fate` costs more than running a typical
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
 * Verifier which can return its result without a `Fate`.
 *
 * @category Verifiers
 */
export interface VerifierCheckable<ValueT = unknown> {
	check(value?: ValueT | null, flags?: VerifierFlags): Promise<VerifierCheck>;
	/** `false` when `verify` was replaced, e.g. by a subclass, and must be called instead of `check`. */
	canCheck(): boolean;
}

/**
 * Create the `Fate` returned to callers from a check result. `ok()` is `true` only when the
 * outcome is `pass`. When verification threw, `errorCode()` has the reason.
 * @param check
 *
 * @category Verifiers
 */
export function verifierCheckFate(check: VerifierCheck): Fate<VerifierResult> {
	const fate = new Fate<VerifierResult>({
		data: check.result
	});

	if (check.errorCode) {
		return fate.setErrorCode(check.errorCode);
	}

	return fate.setSuccess(check.result?.outcome === 'pass');
}
