
import {type LogLike} from '@toreda/shared-types';
import {type VerifierResult} from '../../verifier/result';
import {Fate} from '@toreda/fate';

/**
 * Parameters required for each explain banner call.
 *
 * @category Explain
 */
export interface ExplainBannerInit {
	input: unknown;
	result: Fate<VerifierResult>;
	base: LogLike;
}
