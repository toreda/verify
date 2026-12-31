import {verifyBigInt} from '../../../src/verify/big/int';

describe('verifyBigInt', () => {
	for (const value of [BigInt(10), BigInt(0), BigInt(-5), BigInt(Number.MAX_SAFE_INTEGER) * BigInt(10)]) {
		it(`should pass for bigint ${value}n`, () => {
			const result = verifyBigInt(value);

			expect(result.ok()).toBe(true);
			expect(result.errorCode()).toBe('');
			expect(result.data).toBe(value);
		});
	}

	for (const value of [undefined, null]) {
		it(`should fail with missing for ${value}`, () => {
			expect(verifyBigInt(value).errorCode()).toBe('missing');
		});
	}

	for (const value of [10, '10', '10n', 1.5, NaN, {}, true]) {
		it(`should fail with bad_value_type for ${String(value)}`, () => {
			const result = verifyBigInt(value);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe('bad_value_type');
			expect(result.data).toBeNull();
		});
	}
});
