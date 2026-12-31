import {isEmpty} from '../../src/is/empty';
const EMPTY_ARRAY: string[] = [];

describe('empty', () => {
	it(`should return false when value is undefined`, () => {
		expect(isEmpty(undefined)).toBe(false);
	});

	it(`should return false when value is null`, () => {
		expect(isEmpty(null)).toBe(false);
	});

	it(`should return false when value is a non-empty array`, () => {
		expect(isEmpty([11, 'aa'])).toBe(false);
	});

	it(`should return true when value is an empty array`, () => {
		expect(isEmpty(EMPTY_ARRAY)).toBe(true);
	});

	it(`should return true when value is an empty object`, () => {
		expect(isEmpty({})).toBe(true);
	});

	it(`should return false when value is a non-empty string`, () => {
		expect(isEmpty('aaaaaa')).toBe(false);
	});

	it(`should return false when value is a non-empty string`, () => {
		expect(isEmpty('aaaaaa')).toBe(false);
	});

	it(`should return true when value is a space-padded empty string`, () => {
		let value = ' ';

		for (let i = 0; i < 5; i++) {
			expect(isEmpty(value)).toBe(true);
			value += ' ';
		}
	});

	it(`should return true when value is an non-empty object`, () => {
		expect(
			isEmpty({
				one: 'aaaaa'
			})
		).toBe(false);
	});

	it(`should return false when value is a boolean (true)`, () => {
		expect(isEmpty(true)).toBe(false);
	});

	it(`should return false when value is a boolean (true)`, () => {
		expect(isEmpty(false)).toBe(false);
	});

	it(`should return false when value is a falsy number (0)`, () => {
		expect(isEmpty(0)).toBe(false);
	});

	it(`should return false when value is a truthy number`, () => {
		expect(isEmpty(1)).toBe(false);
		expect(isEmpty(10000)).toBe(false);
		expect(isEmpty(-1)).toBe(false);
	});

	it(`should check the size of maps and sets`, () => {
		expect(isEmpty(new Map())).toBe(true);
		expect(isEmpty(new Map([['a', 1]]))).toBe(false);
		expect(isEmpty(new Set())).toBe(true);
		expect(isEmpty(new Set([1]))).toBe(false);
	});

	it(`should check the length of binary data`, () => {
		expect(isEmpty(new ArrayBuffer(0))).toBe(true);
		expect(isEmpty(new ArrayBuffer(2))).toBe(false);
		expect(isEmpty(new Uint8Array(0))).toBe(true);
		expect(isEmpty(new Uint8Array(2))).toBe(false);
	});

	it(`should return false for built-in objects without keys`, () => {
		expect(isEmpty(new Date())).toBe(false);
		expect(isEmpty(Promise.resolve())).toBe(false);
		expect(isEmpty(/a/)).toBe(false);
	});

	it(`should return false for bigints`, () => {
		expect(isEmpty(BigInt(0))).toBe(false);
		expect(isEmpty(BigInt(5))).toBe(false);
	});

	it(`should return true for class instances without fields`, () => {
		class NoFields {}
		expect(isEmpty(new NoFields())).toBe(true);
	});
});
