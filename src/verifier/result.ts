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
	/** Description of each matcher that failed, with the value, like `value (150) is < 100`. */
	failedMatchers: string[];
	/**
	 * Readable message for each matcher that failed, like `Must be less than 100`. Messages
	 * don't include the value, so they're safe to show to users and to log.
	 */
	messages: string[];
}

/**
 * Creates VerifyResult and initialize with provided values, or default when
 * none provided.
 * @param params
 *
 * @category Verifiers
 */
export function verifierResult(params?: Partial<VerifierParams>): VerifierResult {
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
		failedMatchers: [],
		messages: []
	};
}
