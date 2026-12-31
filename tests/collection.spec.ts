import {collectionItems, collectionSize} from '../src/collection';

describe('collection helpers', () => {
	const NON_COLLECTIONS: unknown[] = [undefined, null, 'abc', 3, true, {}, {length: 2}, new WeakSet()];

	describe('collectionItems', () => {
		it(`should return array items`, () => {
			expect([...(collectionItems(['a', 'b']) ?? [])]).toEqual(['a', 'b']);
		});

		it(`should return set items`, () => {
			expect([...(collectionItems(new Set([1, 2])) ?? [])]).toEqual([1, 2]);
		});

		it(`should return map values, not keys`, () => {
			expect([...(collectionItems(new Map([['k', 'v']])) ?? [])]).toEqual(['v']);
		});

		for (const value of NON_COLLECTIONS) {
			it(`should return null for non-collection ${Object.prototype.toString.call(value)}`, () => {
				expect(collectionItems(value)).toBeNull();
			});
		}
	});

	describe('collectionSize', () => {
		it(`should return the size of arrays, sets, and maps`, () => {
			expect(collectionSize([1, 2, 3])).toBe(3);
			expect(collectionSize([])).toBe(0);
			expect(collectionSize(new Set([1]))).toBe(1);
			expect(collectionSize(new Map([[1, 2]]))).toBe(1);
		});

		for (const value of NON_COLLECTIONS) {
			it(`should return null for non-collection ${Object.prototype.toString.call(value)}`, () => {
				expect(collectionSize(value)).toBeNull();
			});
		}
	});
});
