import {isOneOf} from '../../../src/is/one/of';

describe('isOneOf', () => {
	const obj = {};
	const cases: [string, unknown, readonly unknown[], boolean][] = [
		['a listed value', 'b', ['a', 'b'], true],
		['a value that is not listed', 'c', ['a', 'b'], false],
		['an empty list', 'a', [], false],
		['a string against a number', '1', [1], false],
		['-0 against 0', -0, [0], true],
		['a bigint', 1n, [1n], true],
		['the same object', obj, [obj], true],
		['an equal but different object', {}, [{}], false],
		['a listed null', null, [null], true],
		['a listed undefined', undefined, [undefined], true],
		['NaN against a listed NaN', NaN, [NaN], false],
		['a listed value next to NaN', 'a', ['a', NaN], true]
	];

	it.each(cases)(`should check %s`, (_name, value, list, expected) => {
		expect(isOneOf(value, list)).toBe(expected);
	});

	it(`should return false when the list is not an array`, () => {
		expect(isOneOf('a', 'a' as any)).toBe(false);
		expect(isOneOf('a', null as any)).toBe(false);
		expect(isOneOf('a', new Set(['a']) as any)).toBe(false);
	});
});
