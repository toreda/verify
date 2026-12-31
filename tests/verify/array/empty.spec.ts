import {verifyArrayEmpty} from '../../../src/verify/array/empty';

describe('verifyArrayEmpty', () => {
	it(`should pass for an empty array`, () => {
		const value: string[] = [];
		const result = verifyArrayEmpty<string>(value);

		expect(result.ok()).toBe(true);
		expect(result.errorCode()).toBe('');
		expect(result.data).toBe(value);
	});

	it(`should fail with not_empty for an array with items`, () => {
		const result = verifyArrayEmpty(['a']);

		expect(result.ok()).toBe(false);
		expect(result.errorCode()).toBe('not_empty');
		expect(result.data).toBeNull();
	});

	it(`should fail with not_empty for a sparse array with length`, () => {
		expect(verifyArrayEmpty(new Array(3)).errorCode()).toBe('not_empty');
	});

	for (const value of [undefined, null]) {
		it(`should fail with missing for ${value}`, () => {
			expect(verifyArrayEmpty(value).errorCode()).toBe('missing');
		});
	}

	for (const value of ['', 'abc', 0, {}, new Set(), new Map(), {length: 0}]) {
		it(`should fail with bad_format for non-array ${JSON.stringify(value)}`, () => {
			const result = verifyArrayEmpty(value);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe('bad_format');
		});
	}
});
