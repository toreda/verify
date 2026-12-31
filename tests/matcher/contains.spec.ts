import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, RuleBuild, unknown, string];

describe('Contains rules', () => {
	describe('oneOf', () => {
		const cases: Case[] = [
			[
				'array with a listed element',
				(v) => v.contains.oneOf(['red', 'blue']),
				['blue', 'yellow'],
				'pass'
			],
			['array without listed elements', (v) => v.contains.oneOf(['red', 'blue']), ['green'], 'fail'],
			['empty array', (v) => v.contains.oneOf(['red']), [], 'fail'],
			['set with a listed element', (v) => v.contains.oneOf(['red']), new Set(['red']), 'pass'],
			['map value', (v) => v.contains.oneOf(['red']), new Map([['k', 'red']]), 'pass'],
			['map key', (v) => v.contains.oneOf(['red']), new Map([['red', 'k']]), 'fail'],
			['NaN in the list', (v) => v.contains.oneOf([NaN]), [NaN], 'fail'],
			['NaN in the list with other elements', (v) => v.contains.oneOf(['red', NaN]), ['red'], 'fail'],
			['not with NaN in the list', (v) => v.contains.not.oneOf([NaN]), [1], 'fail'],
			['NaN element without NaN in the list', (v) => v.contains.oneOf([1]), [NaN], 'fail'],
			['NaN element next to a listed element', (v) => v.contains.oneOf([1]), [NaN, 1], 'pass'],
			['null element', (v) => v.contains.oneOf([null]), [null], 'pass'],
			['string value', (v) => v.contains.oneOf(['red']), 'red', 'fail'],
			['string value containing a listed element', (v) => v.contains.oneOf(['red']), 'xredx', 'fail'],
			['not with a listed element', (v) => v.contains.not.oneOf(['red']), ['red'], 'fail'],
			['not without listed elements', (v) => v.contains.not.oneOf(['red']), ['blue'], 'pass'],
			['not with a string value', (v) => v.contains.not.oneOf(['red']), 'blue', 'fail'],
			['list that is not an array', (v) => v.contains.oneOf('red'), ['red'], 'fail'],
			['not with list that is not an array', (v) => v.contains.not.oneOf('red'), ['blue'], 'fail'],
			['must.contain', (v) => v.must.contain.oneOf(['a']), ['a'], 'pass']
		];

		it.each(cases)(`should check %s`, (_name, build, input, expected) => {
			expect(ruleOutcome(build, input)).toBe(expected);
		});

		it(`should find the last element of a long list`, () => {
			const list = Array.from({length: 10000}, (_, i) => i);

			expect(ruleOutcome((v) => v.contains.oneOf(list), [9999])).toBe('pass');
			expect(ruleOutcome((v) => v.contains.oneOf(list), [10000])).toBe('fail');
		});
	});

	describe('is.oneOf', () => {
		const obj = {};
		const cases: Case[] = [
			['a listed value', (v) => v.is.oneOf(['red', 'blue']), 'blue', 'pass'],
			['a value that is not listed', (v) => v.is.oneOf(['red', 'blue']), 'green', 'fail'],
			['an empty list', (v) => v.is.oneOf([]), 'red', 'fail'],
			['a string that is not strictly equal', (v) => v.is.oneOf([1]), '1', 'fail'],
			['-0 against 0', (v) => v.is.oneOf([0]), -0, 'pass'],
			['the same object', (v) => v.is.oneOf([obj]), obj, 'pass'],
			['an equal but different object', (v) => v.is.oneOf([{}]), {}, 'fail'],
			['a listed null', (v) => v.is.oneOf([null]), null, 'pass'],
			['an array value against its items', (v) => v.is.oneOf(['red']), ['red'], 'fail'],
			['NaN in the list', (v) => v.is.oneOf([NaN]), NaN, 'fail'],
			['NaN in the list with other values', (v) => v.is.oneOf(['red', NaN]), 'red', 'fail'],
			['not with NaN in the list', (v) => v.is.not.oneOf([NaN]), 1, 'fail'],
			['not with a listed value', (v) => v.is.not.oneOf(['red']), 'red', 'fail'],
			['not with a value that is not listed', (v) => v.is.not.oneOf(['red']), 'blue', 'pass'],
			['a list that is not an array', (v) => v.is.oneOf('red' as any), 'red', 'fail'],
			['not with a list that is not an array', (v) => v.is.not.oneOf('red' as any), 'blue', 'fail'],
			['must.be', (v) => v.must.be.oneOf(['a']), 'a', 'pass'],
			['and.is', (v) => v.is.type('string').and.is.oneOf(['a']), 'a', 'pass']
		];

		it.each(cases)(`should check %s`, (_name, build, input, expected) => {
			expect(ruleOutcome(build, input)).toBe(expected);
		});
	});

	describe('noneOf', () => {
		const cases: Case[] = [
			['array with a listed element', (v) => v.contains.noneOf(['green']), ['green'], 'fail'],
			['array without listed elements', (v) => v.contains.noneOf(['green']), ['red'], 'pass'],
			['empty array', (v) => v.contains.noneOf(['green']), [], 'pass'],
			['empty list', (v) => v.contains.noneOf([]), ['a'], 'pass'],
			['string value', (v) => v.contains.noneOf(['green']), 'red', 'fail'],
			['not with a listed element', (v) => v.contains.not.noneOf(['green']), ['green'], 'pass'],
			['NaN element', (v) => v.contains.noneOf(['green']), [NaN], 'fail'],
			[
				'NaN element next to unlisted elements',
				(v) => v.contains.noneOf(['green']),
				['red', NaN],
				'fail'
			],
			['NaN element in a set', (v) => v.contains.noneOf(['green']), new Set([NaN]), 'fail'],
			['NaN map value', (v) => v.contains.noneOf(['green']), new Map([['k', NaN]]), 'fail'],
			['NaN in the list', (v) => v.contains.noneOf([NaN]), ['red'], 'fail'],
			['not with NaN in the list', (v) => v.contains.not.noneOf([NaN]), ['red'], 'fail'],
			['string NaN element', (v) => v.contains.noneOf(['green']), ['NaN'], 'pass']
		];

		it.each(cases)(`should check %s`, (_name, build, input, expected) => {
			expect(ruleOutcome(build, input)).toBe(expected);
		});
	});

	describe('allOf', () => {
		const cases: Case[] = [
			['array with every element', (v) => v.contains.allOf(['a', 'b']), ['b', 'a', 'c'], 'pass'],
			['array missing an element', (v) => v.contains.allOf(['a', 'b']), ['a'], 'fail'],
			['array repeating one element', (v) => v.contains.allOf(['a', 'b']), ['a', 'a'], 'fail'],
			['list repeating one element', (v) => v.contains.allOf(['a', 'a']), ['a'], 'pass'],
			['empty list', (v) => v.contains.allOf([]), [], 'pass'],
			['set with every element', (v) => v.contains.allOf([1, 2]), new Set([2, 1]), 'pass'],
			['not with every element', (v) => v.contains.not.allOf(['a', 'b']), ['a', 'b'], 'fail'],
			['not missing an element', (v) => v.contains.not.allOf(['a', 'b']), ['a'], 'pass'],
			['number value', (v) => v.contains.allOf([1]), 1, 'fail'],
			['NaN in the list', (v) => v.contains.allOf([1, NaN]), [1, NaN], 'fail'],
			['not with NaN in the list', (v) => v.contains.not.allOf([NaN]), [1], 'fail'],
			['NaN element next to every listed element', (v) => v.contains.allOf([1, 2]), [1, NaN, 2], 'pass']
		];

		it.each(cases)(`should check %s`, (_name, build, input, expected) => {
			expect(ruleOutcome(build, input)).toBe(expected);
		});
	});

	describe('counts', () => {
		const cases: Case[] = [
			['atLeast with more elements', (v) => v.contains.atLeast(2), [1, 2, 3], 'pass'],
			['atLeast with the same count', (v) => v.contains.atLeast(3), [1, 2, 3], 'pass'],
			['atLeast with fewer elements', (v) => v.contains.atLeast(2), [1], 'fail'],
			['atMost with fewer elements', (v) => v.contains.atMost(5), [1], 'pass'],
			['atMost with more elements', (v) => v.contains.atMost(1), [1, 2], 'fail'],
			['exactly with the same count', (v) => v.contains.exactly(3), [1, 2, 3], 'pass'],
			['exactly with more elements', (v) => v.contains.exactly(2), [1, 2, 3], 'fail'],
			['exactly for a set', (v) => v.contains.exactly(2), new Set([1, 2]), 'pass'],
			['exactly for a map', (v) => v.contains.exactly(1), new Map([[1, 2]]), 'pass'],
			['exactly for a string', (v) => v.contains.exactly(3), 'abc', 'fail'],
			['exactly for a number', (v) => v.contains.exactly(3), 3, 'fail'],
			['not exactly for a string', (v) => v.contains.not.exactly(3), 'abc', 'fail'],
			['atLeast with a string count', (v) => v.contains.atLeast('2'), [1, 2], 'fail'],
			['not atLeast with a NaN count', (v) => v.contains.not.atLeast(NaN), [1, 2], 'fail']
		];

		it.each(cases)(`should check %s`, (_name, build, input, expected) => {
			expect(ruleOutcome(build, input)).toBe(expected);
		});
	});

	it(`should end the message for NaN in the list with (invalid arguments)`, () => {
		const result = ruleCheck((v) => v.contains.oneOf([1, NaN]), [1]);

		expect(result?.failedMatchers[0]).toMatch(/\(invalid arguments\)$/);
	});

	it(`should check the README example`, () => {
		const build: RuleBuild = (v) => v.contains.oneOf(['red', 'blue']).and.contains.noneOf(['green']);

		expect(ruleOutcome(build, ['blue', 'yellow'])).toBe('pass');
		expect(ruleOutcome(build, ['blue', 'green'])).toBe('fail');
	});

	it(`should describe failures with the matcher name and list`, () => {
		const result = ruleCheck((v) => v.contains.allOf(['a', 'b']), ['a']);

		expect(result?.failedMatchers).toEqual(['value contains allOf a,b']);
	});
});
