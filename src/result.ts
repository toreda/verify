import {type VerifierResult} from './verifier/result';

/**
 * Successful result. `data` has the verified value.
 *
 * @category Results
 */
export interface ResultOk<DataT> {
	readonly ok: true;
	readonly data: DataT;
	readonly errorCode: '';
}

/**
 * Failed result. `errorCode` says why, and `data` is `null`.
 *
 * @category Results
 */
export interface ResultFail {
	readonly ok: false;
	readonly data: null;
	readonly errorCode: string;
	/**
	 * Path to the value that failed, e.g. `['address', 'zip']` or `['tags', 2]`. Set by
	 * schemas. Empty when the input itself failed.
	 */
	readonly path?: readonly (string | number)[];
}

/**
 * Result of a check or schema. Check `ok` to narrow `data`: it's a `DataT` when `ok` is
 * `true`, and `null` with an `errorCode` when `ok` is `false`. Results are frozen, so they can
 * be read but not changed. `data` isn't frozen: freezing is done in place, and `data` is often
 * the caller's own value.
 *
 * @category Results
 */
export type Result<DataT> = ResultOk<DataT> | ResultFail;

/**
 * Result of a ruleset. Same as `Result`, plus `report`, which describes every rule checked,
 * whether or not verification passed.
 *
 * @category Results
 */
export type ReportResult<DataT> = Result<DataT> & {readonly report: VerifierResult};

/**
 * Create a frozen successful result.
 * @param data		Verified value.
 *
 * @category Results
 */
export function resultOk<DataT>(data: DataT): ResultOk<DataT> {
	return Object.freeze({ok: true, data: data, errorCode: ''});
}

/**
 * Create a frozen failed result.
 * @param errorCode		Reason verification failed.
 * @param path			(optional) Path to the value that failed.
 *
 * @category Results
 */
export function resultFail(errorCode: string, path?: readonly (string | number)[]): ResultFail {
	if (path === undefined) {
		return Object.freeze({ok: false, data: null, errorCode: errorCode});
	}

	return Object.freeze({ok: false, data: null, errorCode: errorCode, path: Object.freeze([...path])});
}

/**
 * Determine if `value` has the shape of a `Result`: a boolean `ok` and a string `errorCode`.
 * Used to check results returned by caller code, like custom type verifiers.
 * @param value
 *
 * @category Results
 */
export function isResult(value: unknown): value is Result<unknown> {
	if (typeof value !== 'object' || value === null) {
		return false;
	}

	const o = value as {ok?: unknown; errorCode?: unknown};
	return typeof o.ok === 'boolean' && typeof o.errorCode === 'string';
}
