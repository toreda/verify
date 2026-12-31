import {isDataObject} from '../../../src/is/data/object';

const EMPTY_OBJECT = {};
const EMPTY_STRING = '';
const EMPTY_ARRAY: any[] = [];

describe('isDataObject', () => {
	it(`should return true when value is an empty object`, () => {
		expect(isDataObject(EMPTY_OBJECT)).toBe(true);
	});

	it(`should return false when value is an empty array`, () => {
		expect(isDataObject(EMPTY_ARRAY)).toBe(false);
	});

	it(`should return false when value is an empty string`, () => {
		expect(isDataObject(EMPTY_STRING)).toBe(false);
	});

	it(`should return false when value is undefined`, () => {
		expect(isDataObject(undefined)).toBe(false);
	});

	it(`should return false when value is null`, () => {
		expect(isDataObject(null)).toBe(false);
	});
});
