import {type VerifierResult} from './result';
import {type ReportResult, resultFail, resultOk} from '../result';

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
 * Create the frozen result returned to callers. `ok` is `true` only when the outcome is
 * `pass`, and `data` is then `value`. Otherwise `errorCode` is the exception's code when
 * verification threw, or `rules_<outcome>`, e.g. `rules_fail`. `report` always has the report.
 * @param check		Check result.
 * @param value		Verified value.
 *
 * @category Verifiers
 */
export function verifierCheckReport<DataT>(check: VerifierCheck, value: unknown): ReportResult<DataT> {
	const report = check.result;

	if (!check.errorCode && report.outcome === 'pass') {
		return Object.freeze({...resultOk(value as DataT), report: report});
	}

	const errorCode = check.errorCode ? check.errorCode : `rules_${report.outcome}`;
	return Object.freeze({...resultFail(errorCode), report: report});
}
