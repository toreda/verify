import {type VerifierParams} from './params';
import {type Outcome} from '../outcome';
import {type VerifierSummary} from './summary';
import {stringValue} from '../string/value';

/**
 *
 * @category Verifiers
 */
export interface VerifierResult {
	summary: VerifierSummary;
	name: string;
	results: VerifierResult[];
	outcome: Outcome;
	failedMatchers: string[];
}

/**
 * Creates VerifyResult and initialize with provided values, or default when
 * none provided.
 * @param params
 *
 * @category Verifiers
 */
export function verifierResult<InputT = unknown>(params?: Partial<VerifierParams<InputT>>): VerifierResult {
	return {
		name: stringValue('_default_', params?.name) ?? '_default_',
		results: [],
		outcome: 'fail',
		summary: {
			counts: {
				error: 0,
				errorPct: 0,
				fail: 0,
				failPct: 0,
				pass: 0,
				passPct: 0,
				skip: 0,
				skipPct: 0,
				forgivenFails: 0,
				failTotal: 0,
				total: 0,
				maxErrors: 0,
				maxFails: 0
			}
		},
		failedMatchers: []
	};
}
