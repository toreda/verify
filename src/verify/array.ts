import type {VerifierFlags} from '../verifier/flags';
import {type Result, resultOk, resultFail} from '../result';

/**
 * Verify Value is Array
 *
 * Determine if value is an array and report error codes when input is invalid.
 * @param			value
 * @param			flags
 *
 * @category Verifiers
 */
export function verifyArray<ValueT>(value?: unknown | unknown[], flags?: VerifierFlags): Result<ValueT[]> {
	if (value === undefined || value === null) {
		return resultFail('missing');
	}

	if (!Array.isArray(value)) {
		return resultFail('bad_format');
	}

	const empty = value.length === 0;

	// Empty arrays are valid by default unless flags.allow.empty is explicitly true.
	if (empty && flags?.allow?.empty === false) {
		return resultFail('empty');
	}

	return resultOk(value);
}
