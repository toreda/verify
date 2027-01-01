import {valueIsType, valueTypeSupported} from '../../src/value/is/type';
import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

describe('Union type specs in rules', () => {
	describe('valueIsType', () => {
		const cases: [string, unknown, boolean][] = [
			['string | null', 'a', true],
			['string | null', null, true],
			['string | null', 1, false],
			['string|null', null, true],
			['  int  |  string[]  ', ['a'], true],
			['int | string[]', ['a', 1], false],
			['int | string[]?', undefined, true],
			['int | undefined', undefined, true],
			['number | boolean | null', false, true],
			['number | strnig', 1, false],
			['string |', 'a', false],
			['| string', 'a', false],
			['string || null', null, false]
		];

		it.each(cases)(`should check %p against %p`, (spec, value, expected) => {
			expect(valueIsType(value, spec)).toBe(expected);
		});

		it(`should still reject single specs with surrounding spaces`, () => {
			expect(valueIsType('a', ' string')).toBe(false);
			expect(valueTypeSupported('string ')).toBe(false);
		});
	});

	describe('valueTypeSupported', () => {
		it(`should require every member to be supported`, () => {
			expect(valueTypeSupported('string | null')).toBe(true);
			expect(valueTypeSupported('string | int[]?')).toBe(true);
			expect(valueTypeSupported('string | strnig')).toBe(false);
			expect(valueTypeSupported('string | ')).toBe(false);
			expect(valueTypeSupported(5)).toBe(false);
		});
	});

	describe('matchers', () => {
		const cases: [string, RuleBuild, unknown, string][] = [
			['is.type with a matching member', (v) => v.is.type('string | null'), null, 'pass'],
			['is.type without a matching member', (v) => v.is.type('string | null'), 1, 'fail'],
			['is.not.type with a matching member', (v) => v.is.not.type('string | null'), 'a', 'fail'],
			['is.not.type without a matching member', (v) => v.is.not.type('string | null'), 1, 'pass'],
			['must.match.type', (v) => v.must.match.type('int | string[]'), ['a'], 'pass'],
			['matches.type', (v) => v.matches.type('int | string[]'), [1], 'fail'],
			['and.matches.type', (v) => v.is.truthy().and.matches.type('int | url'), 'https://a.b', 'pass'],
			[
				'must.havePropertyWithType',
				(v) => v.must.havePropertyWithType('id', 'int | string'),
				{id: 'x'},
				'pass'
			],
			[
				'must.havePropertyWithType, no match',
				(v) => v.must.havePropertyWithType('id', 'int | string'),
				{id: true},
				'fail'
			],
			['an unsupported member', (v) => v.is.type('string | strnig'), 'a', 'fail'],
			['not with an unsupported member', (v) => v.is.not.type('string | strnig'), 1, 'fail'],
			['an empty member', (v) => v.is.type('string |'), 'a', 'fail'],
			['not with an empty member', (v) => v.is.not.type('string |'), 1, 'fail']
		];

		it.each(cases)(`should check %s`, (_name, build, input, expected) => {
			expect(ruleOutcome(build, input)).toBe(expected);
		});

		it(`should describe the union in messages`, () => {
			const result = ruleCheck((v) => v.is.type('string | null'), 1);

			expect(result.messages).toEqual(['Must be of type string | null']);
			expect(result.failedMatchers).toEqual(['value (1) is type string | null']);
			expect(ruleCheck((v) => v.is.type('string | strnig'), 1).failedMatchers).toEqual([
				'value (1) is type string | strnig (invalid arguments)'
			]);
		});
	});
});
