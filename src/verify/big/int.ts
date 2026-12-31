import {isBigInt} from '../../is/big/int';
import {type Result, resultOk, resultFail} from '../../result';

/**
 * Deteremine if provided value is a valid BigInt.
 * @param value
 *
 * @category Verifiers
 */
export function verifyBigInt(value?: unknown): Result<bigint> {
	if (value === undefined || value === null) {
		return resultFail('missing');
	}

	if (!isBigInt(value)) {
		return resultFail('bad_value_type');
	}

	return resultOk(value);
}
