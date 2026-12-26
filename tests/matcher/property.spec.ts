import {hasProperty, isPropertyKey} from '../../src/has/property';
import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, RuleBuild, unknown, string];

class WithGetter {
	public get id(): number {
		return 1;
	}
}

describe('Property rules', () => {
	describe('haveProperty', () => {
		const nullProto = Object.create(null);
		nullProto.id = 1;

		const cases: Case[] = [
			['own property', (v) => v.must.haveProperty('id'), {id: 1}, 'pass'],
			['undefined property', (v) => v.must.haveProperty('id'), {id: undefined}, 'pass'],
			['missing property', (v) => v.must.haveProperty('id'), {}, 'fail'],
			['inherited Object member', (v) => v.must.haveProperty('toString'), {}, 'fail'],
			['own toString', (v) => v.must.haveProperty('toString'), {toString: () => 'a'}, 'pass'],
			['class getter', (v) => v.must.haveProperty('id'), new WithGetter(), 'pass'],
			['object without prototype', (v) => v.must.haveProperty('id'), nullProto, 'pass'],
			['null', (v) => v.must.haveProperty('id'), null, 'fail'],
			['array index', (v) => v.must.haveProperty(1), ['a', 'b'], 'pass'],
			['not with missing property', (v) => v.must.not.haveProperty('id'), {}, 'pass'],
			['not with own property', (v) => v.must.not.haveProperty('id'), {id: 1}, 'fail'],
			['object as name', (v) => v.must.haveProperty({}), {}, 'fail'],
			['not with object as name', (v) => v.must.not.haveProperty({}), {}, 'fail']
		];

		it.each(cases)(`should check %s`, async (_name, build, input, expected) => {
			expect(await ruleOutcome(build, input)).toBe(expected);
		});

		it(`should describe failures with the property name`, async () => {
			const result = await ruleCheck((v) => v.must.haveProperty('id'), {});

			expect(result?.failedMatchers).toEqual(['value [2 items] must haveProperty id']);
		});
	});

	describe('havePropertyWithType', () => {
		const cases: Case[] = [
			['number', (v) => v.must.havePropertyWithType('id', 'number'), {id: 1}, 'pass'],
			['wrong type', (v) => v.must.havePropertyWithType('id', 'string'), {id: 1}, 'fail'],
			['string', (v) => v.must.havePropertyWithType('id', 'string'), {id: 'a'}, 'pass'],
			['array type', (v) => v.must.havePropertyWithType('id', 'int[]'), {id: [1]}, 'pass'],
			['boolean', (v) => v.must.havePropertyWithType('ok', 'boolean'), {ok: false}, 'pass'],
			[
				'optional type with missing property',
				(v) => v.must.havePropertyWithType('id', 'string?'),
				{},
				'fail'
			],
			[
				'optional type with undefined',
				(v) => v.must.havePropertyWithType('id', 'string?'),
				{id: undefined},
				'pass'
			],
			[
				'inherited Object member',
				(v) => v.must.havePropertyWithType('toString', 'function'),
				{},
				'fail'
			],
			[
				'not with matching type',
				(v) => v.must.not.havePropertyWithType('id', 'number'),
				{id: 1},
				'fail'
			],
			[
				'not with other type',
				(v) => v.must.not.havePropertyWithType('id', 'number'),
				{id: 'a'},
				'pass'
			],
			['unsupported type', (v) => v.must.havePropertyWithType('id', 'banana'), {id: 1}, 'fail'],
			[
				'not with unsupported type',
				(v) => v.must.not.havePropertyWithType('id', 'banana'),
				{id: 1},
				'fail'
			]
		];

		it.each(cases)(`should check %s`, async (_name, build, input, expected) => {
			expect(await ruleOutcome(build, input)).toBe(expected);
		});

		it(`should describe failures with the property name and type`, async () => {
			const result = await ruleCheck((v) => v.must.havePropertyWithType('id', 'string'), {id: 1});

			expect(result?.failedMatchers).toEqual(['value [2 items] must havePropertyWithType id, string']);
		});
	});

	describe('hasProperty', () => {
		it(`should return true for string properties of strings`, () => {
			expect(hasProperty('abc', 'length')).toBe(true);
		});

		it(`should return false for undefined`, () => {
			expect(hasProperty(undefined, 'id')).toBe(false);
		});

		it(`should return true for symbol properties`, () => {
			const key = Symbol('key');
			expect(hasProperty({[key]: 1}, key)).toBe(true);
		});
	});

	describe('isPropertyKey', () => {
		it.each(['a', 1, Symbol('s')])(`should return true for %p`, (value) => {
			expect(isPropertyKey(value)).toBe(true);
		});

		it.each([{}, null, undefined, true])(`should return false for %p`, (value) => {
			expect(isPropertyKey(value)).toBe(false);
		});
	});
});
