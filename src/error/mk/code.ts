
import type {ErrorCodeFlags} from '../code/flags';
import {errorCodePathDelimiter} from '../code/path/delimiter';
import {errorCodeToken} from '../code/token';

/**
 * Create error code with error path details.
 * @param			code
 * @param			root
 * @param			path
 * @param			opts
 *
 * @category Errors
 */
export function errorMkCode<CodeT extends string, RootT extends string, PathT = string | unknown>(
	code: CodeT,
	root: RootT,
	path?: PathT | PathT[],
	opts?: ErrorCodeFlags
): string {
	const codeToken = errorCodeToken(opts?.codeToken);
	const pathDelim = errorCodePathDelimiter(opts?.pathDelimiter);
	let base: string;

	if (Array.isArray(path)) {
		base = `${root}${pathDelim}${path.join(pathDelim)}`;
	} else if (typeof path === 'string') {
		base = `${root}${pathDelim}${path}`;
	} else {
		base = `${root}`;
	}

	return `${base}${codeToken}${code}`;
}
