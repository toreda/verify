import {arrayAppend} from '../../src/array/append';

describe('arrayAppend', () => {
	it(`should add the items to the end of the target, in order`, () => {
		const target = [1, 2];

		arrayAppend(target, [3, 4]);

		expect(target).toStrictEqual([1, 2, 3, 4]);
	});

	it(`should leave the target as it is for an empty list`, () => {
		const target = ['a'];

		arrayAppend(target, []);

		expect(target).toStrictEqual(['a']);
	});

	it(`should add more items than a function call can take as arguments`, () => {
		const items = Array.from({length: 300000}, (_item, i) => i);
		const target: number[] = [];

		arrayAppend(target, items);

		expect(target.length).toBe(300000);
		expect(target[299999]).toBe(299999);
	});
});
