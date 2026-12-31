
import {Codes} from '../../codes';
import {Fate} from '@toreda/fate';
import {verifierLabel} from '../../verifier/label';
import {errorMkCode} from '../../error/mk/code';
import {type VerifierFlags} from '../../verifier/flags';

/**
 * Verify String Id
 *
 * Check if value is a valid id string according to the optional validation rules when provided.
 * Uses default rules when not provided.
 * @param id
 * @param value
 * @param flags
 *
 * @category Verifiers
 */
export function verifyStringId(id: string, value: unknown, flags?: VerifierFlags): Fate<string> {
	const fate = new Fate<string>();

	let pathAppend: string[] = [];
	let pathPrepend: string[] = [];

	// Use of conditional plus Array checks rather than ternary statements with assignment due to
	// TypeScript incorrectly flagging the array values as possibly undefined.
	if (flags && flags.error) {
		if (Array.isArray(flags.error.pathPrepend)) {
			pathPrepend = [...flags.error.pathPrepend];
		}

		if (Array.isArray(flags.error.pathAppend)) {
			pathAppend = [...flags.error.pathAppend];
		}
	}

	const errorRoot = typeof flags?.error?.root === 'string' ? flags?.error?.root : id;
	const label = verifierLabel(flags?.valueLabel);

	if (id === null || id === undefined) {
		return fate.setErrorCode(
			errorMkCode(Codes.missingArg(), 'id', [...pathPrepend, 'arg', ...pathAppend])
		);
	}

	if (typeof id !== 'string') {
		return fate.setErrorCode(
			errorMkCode(Codes.badArgFormat(), 'id', [...pathPrepend, 'arg', ...pathAppend])
		);
	}

	if (value === undefined) {
		return fate.setErrorCode(
			errorMkCode(Codes.missingArg(), errorRoot, [...pathPrepend, label, ...pathAppend])
		);
	}

	// Must do null check BEFORE the not a string check, otherwise the null check condition
	// will not be executed.
	if (value === null && flags?.allow?.null === true) {
		fate.data = null;
		return fate.setSuccess(true);
	}

	if (typeof value !== 'string') {
		return fate.setErrorCode(
			errorMkCode(Codes.badFormat(), errorRoot, [...pathPrepend, label, ...pathAppend])
		);
	}

	const trimmed = flags?.notrim !== true ? value.trim() : value;

	if (!trimmed) {
		if (flags?.allow?.empty !== true) {
			return fate.setErrorCode(errorMkCode('empty', errorRoot, [...pathPrepend, label, ...pathAppend]));
		}
	}

	if (flags?.length) {
		if (typeof flags.length.max === 'number' && trimmed.length > flags.length.max) {
			return fate.setErrorCode(
				errorMkCode('too_long', errorRoot, [...pathPrepend, label, ...pathAppend])
			);
		}

		if (typeof flags.length.min === 'number' && trimmed.length < flags.length.min) {
			return fate.setErrorCode(
				errorMkCode('too_short', errorRoot, [...pathPrepend, label, ...pathAppend])
			);
		}
	}

	fate.data = value;
	return fate.setSuccess(true);
}
