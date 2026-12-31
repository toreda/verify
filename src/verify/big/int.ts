
import {Fate} from '@toreda/fate';
import {isBigInt} from '../../is/big/int';

/**
 * Deteremine if provided value is a valid BigInt.
 * @param value
 *
 * @category Verifiers
 */
export function verifyBigInt(value?: unknown): Fate<bigint> {
	const fate = new Fate<bigint>();

	if (value === undefined || value === null) {
		return fate.setErrorCode('missing');
	}

	if (!isBigInt(value)) {
		return fate.setErrorCode('bad_value_type');
	}

	fate.data = value;
	return fate.setSuccess(true);
}
