import {type LogLike} from '@toreda/shared-types';
import {type VerifierResult} from '../../verifier/result';
import {type ReportResult} from '../../result';

/**
 * Parameters required for each explain banner call.
 *
 * @category Explain
 */
export interface ExplainBannerInit {
	input: unknown;
	result: ReportResult<VerifierResult>;
	base: LogLike;
}
