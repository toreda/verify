import {jsonAll, jsonAny, jsonNot, jsonRuleSchema} from '../../src/matcher/json';

describe('Matcher JSON Schema helpers', () => {
	describe('jsonAll', () => {
		it(`should be true for no rules, and false when any rule is false`, () => {
			expect(jsonAll([])).toBe(true);
			expect(jsonAll([true, true])).toBe(true);
			expect(jsonAll([{minimum: 1}, false])).toBe(false);
		});

		it(`should keep the stricter bound`, () => {
			expect(
				jsonAll([
					{minimum: 1, maxLength: 9},
					{minimum: 3, maxLength: 4}
				])
			).toStrictEqual({minimum: 3, maxLength: 4});
		});

		it(`should merge required keys and narrow number to integer`, () => {
			expect(
				jsonAll([
					{type: 'number', required: ['a']},
					{type: 'integer', required: ['a', 'b']}
				])
			).toStrictEqual({type: 'integer', required: ['a', 'b']});
		});

		it(`should put keywords that don't merge in allOf`, () => {
			expect(jsonAll([{pattern: 'a'}, {pattern: 'b'}])).toStrictEqual({
				pattern: 'a',
				allOf: [{pattern: 'b'}]
			});
			expect(jsonAll([{type: 'string'}, {type: 'array'}])).toStrictEqual({
				type: 'string',
				allOf: [{type: 'array'}]
			});
			expect(jsonAll([{allOf: [{a: 1}]}, {allOf: [{b: 1}]}])).toStrictEqual({
				allOf: [{allOf: [{a: 1}]}, {allOf: [{b: 1}]}]
			});
		});
	});

	describe('jsonAny', () => {
		it(`should be true when any rule is true, and false for none`, () => {
			expect(jsonAny([{minimum: 1}, true])).toBe(true);
			expect(jsonAny([])).toBe(false);
			expect(jsonAny([false, {minimum: 1}])).toStrictEqual({minimum: 1});
			expect(jsonAny([{minimum: 1}, {maximum: 0}])).toStrictEqual({
				anyOf: [{minimum: 1}, {maximum: 0}]
			});
		});
	});

	it(`should invert rules and turn booleans into schema objects`, () => {
		expect(jsonNot(true)).toBe(false);
		expect(jsonNot({minimum: 1})).toStrictEqual({not: {minimum: 1}});
		expect(jsonRuleSchema(true)).toStrictEqual({});
		expect(jsonRuleSchema(false)).toStrictEqual({not: {}});
		expect(jsonRuleSchema({minimum: 1})).toStrictEqual({minimum: 1});
	});
});
