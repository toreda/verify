
import {Fate} from '@toreda/fate';
import type {VerifierFlags} from '../verifier/flags';

/**
 * Verify Value is Array
 *
 * Determine if value is an array and report error codes when input is invalid.
 * @param			value
 * @param			flags
 *
 * @category Verifiers
 */
export function verifyArray<ValueT>(value?: unknown | unknown[], flags?: VerifierFlags): Fate<ValueT[]> {
	const fate = new Fate<ValueT[]>();

	if (value === undefined || value === null) {
		return fate.setErrorCode('missing');
	}

	if (!Array.isArray(value)) {
		return fate.setErrorCode('bad_format');
	}

	const empty = value.length === 0;

	// Empty arrays are valid by default unless flags.allow.empty is explicitly true.
	if (empty && flags?.allow?.empty === false) {
		return fate.setErrorCode('empty');
	}

	fate.data = value;
	return fate.setSuccess(true);
}
