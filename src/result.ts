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
}

/**
 * Result of a check, schema, or transform. Check `ok` to narrow `data`: it's a `DataT` when
 * `ok` is `true`, and `null` with an `errorCode` when `ok` is `false`. Results are frozen, so
 * they can be read but not changed.
 *
 * @category Results
 */
export type Result<DataT> = ResultOk<DataT> | ResultFail;

/**
 * Result of a verifier, like a ruleset, rule, or statement. `data` always has the report,
 * whether or not verification passed. `ok` is `true` only when it passed, and `errorCode` is
 * set only when verification threw. Results are frozen, so they can be read but not changed.
 *
 * @category Results
 */
export interface ReportResult<DataT> {
	readonly ok: boolean;
	readonly data: DataT;
	readonly errorCode: string;
}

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
 *
 * @category Results
 */
export function resultFail(errorCode: string): ResultFail {
	return Object.freeze({ok: false, data: null, errorCode: errorCode});
}

/**
 * Create a frozen verifier result.
 * @param data			Verifier report.
 * @param ok			`true` when verification passed.
 * @param errorCode		Reason verification threw, or an empty string.
 *
 * @category Results
 */
export function reportResult<DataT>(data: DataT, ok: boolean, errorCode: string = ''): ReportResult<DataT> {
	return Object.freeze({ok: ok, data: data, errorCode: errorCode});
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
