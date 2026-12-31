import {valueIsType, valueTypeSupported} from '../../src/value/is/type';
import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, unknown, string];

describe('Type rules', () => {
	describe('type', () => {
		const cases: [string, unknown, string][] = [
			['string[]', ['a', 'b'], 'pass'],
			['string[]', ['a', 1], 'fail'],
			['string[]', [1, 'a'], 'fail'],
			['string[]', [], 'pass'],
			['string[]', 'a', 'fail'],
			['int[]', [1, 2], 'pass'],
			['int[]', [1, 1.5], 'fail'],
			['string[]?', undefined, 'pass'],
			['string', ['a'], 'fail'],
			['number', 1.5, 'pass'],
			['number', NaN, 'fail'],
			['number', Infinity, 'fail'],
			['float', 1.5, 'pass'],
			['float', NaN, 'fail'],
			['float', Infinity, 'fail'],
			['float', -Infinity, 'fail'],
			['float', '1.5', 'fail'],
			['double', 1.5, 'pass'],
			['double', NaN, 'fail'],
			['double', Infinity, 'fail'],
			['double', -Infinity, 'fail'],
			['double', '1.5', 'fail'],
			['BigInt', BigInt(5), 'pass'],
			['bigint', BigInt(5), 'pass'],
			['bigint', 5, 'fail'],
			['iterable', [1], 'pass'],
			['iterable', new Set([1]), 'pass'],
			['iterable', 'abc', 'pass'],
			['iterable', 5, 'fail'],
			['array', [], 'pass'],
			['array', {}, 'fail'],
			['string?', 'a', 'pass'],
			['string?', undefined, 'pass'],
			['string?', 1, 'fail'],
			['null', null, 'pass'],
			['null', undefined, 'fail'],
			['undefined', undefined, 'pass'],
			['object', {}, 'pass'],
			['object', null, 'fail'],
			['object', [], 'fail'],
			['function', () => 1, 'pass'],
			['symbol', Symbol('s'), 'pass'],
			['url', 'https://a.com', 'pass'],
			['uint', -1, 'fail'],
			['boolean', false, 'pass'],
			['banana', 'banana', 'fail']
		];

		it.each(cases)(`should check type %s for %p`, async (typeName, input, expected) => {
			expect(await ruleOutcome((v) => v.is.type(typeName), input)).toBe(expected);
		});

		const notCases: Case[] = [
			['other type', 5, 'pass'],
			['same type', 'a', 'fail']
		];

		it.each(notCases)(`should invert type check with not for %s`, async (_name, input, expected) => {
			expect(await ruleOutcome((v) => v.is.not.type('string'), input)).toBe(expected);
		});

		it(`should fail for unsupported type names with not`, async () => {
			expect(await ruleOutcome((v) => v.is.not.type('banana'), 'a')).toBe('fail');
			expect(await ruleOutcome((v) => v.is.not.type(5), 'a')).toBe('fail');
			expect(await ruleOutcome((v) => v.is.not.type('dbl'), 'a')).toBe('fail');
		});

		it(`should check type through match`, async () => {
			expect(await ruleOutcome((v) => v.must.match.type('int[]'), [1])).toBe('pass');
		});

		it(`should describe failures with the type name`, async () => {
			const result = await ruleCheck((v) => v.is.type('string'), 5);

			expect(result?.failedMatchers).toEqual(['value (5) [2 items] is type string']);
		});
	});

	describe('atLeastOneType', () => {
		const cases: [string[], unknown, string][] = [
			[['string', 'number'], 'a', 'pass'],
			[['string', 'number'], 5, 'pass'],
			[['string', 'number'], true, 'fail'],
			[['int'], 5, 'pass'],
			[['int'], 5.5, 'fail'],
			[['url'], 'https://a.com', 'pass'],
			[['null'], null, 'pass'],
			[['string[]'], [1], 'fail'],
			[['string[]'], ['a'], 'pass'],
			[['banana', 'string'], 'a', 'pass'],
			[[], 'a', 'fail']
		];

		it.each(cases)(`should check types %p for %p`, async (typeNames, input, expected) => {
			expect(await ruleOutcome((v) => v.must.match.atLeastOneType(typeNames), input)).toBe(expected);
		});

		const notCases: [string, RuleBuild, unknown, string][] = [
			['matching type', (v) => v.must.not.match.atLeastOneType(['string']), 'a', 'fail'],
			['other type', (v) => v.must.not.match.atLeastOneType(['string']), 5, 'pass'],
			['matches.not', (v) => v.matches.not.atLeastOneType(['string']), 5, 'pass'],
			['unsupported type name', (v) => v.matches.not.atLeastOneType(['banana']), 'a', 'fail'],
			['types that are not an array', (v) => v.matches.not.atLeastOneType('string'), 5, 'fail']
		];

		it.each(notCases)(`should invert with not for %s`, async (_name, build, input, expected) => {
			expect(await ruleOutcome(build, input)).toBe(expected);
		});

		it(`should fail when types are not an array`, async () => {
			expect(await ruleOutcome((v) => v.matches.atLeastOneType('string'), 'a')).toBe('fail');
		});

		it(`should describe failures with the type names`, async () => {
			const result = await ruleCheck((v) => v.must.match.atLeastOneType(['string', 'number']), true);

			expect(result?.failedMatchers).toEqual([
				'value (true) [3 items] must match atLeastOneType string,number'
			]);
		});
	});

	describe('valueTypeSupported', () => {
		it.each(['string', 'string[]', 'string?', 'string[]?', 'int[][]', 'array', 'object', 'BigInt'])(
			`should return true for %p`,
			(typeName) => {
				expect(valueTypeSupported(typeName)).toBe(true);
			}
		);

		it.each(['banana', '', '[]', 'datetime', 'none', 5, null, undefined])(
			`should return false for %p`,
			(typeName) => {
				expect(valueTypeSupported(typeName)).toBe(false);
			}
		);
	});

	describe('valueIsType', () => {
		it(`should check every item of sparse arrays`, () => {
			// eslint-disable-next-line no-sparse-arrays
			expect(valueIsType(['a', , 'b'], 'string[]')).toBe(false);
		});

		it(`should check nested arrays`, () => {
			expect(valueIsType([[1], [2]], 'int[][]')).toBe(true);
			expect(valueIsType([[1], 2], 'int[][]')).toBe(false);
		});
	});
});
