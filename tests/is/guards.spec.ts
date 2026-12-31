import {isArray} from '../../src/is/array';
import {isIpv4Quads} from '../../src/is/ipv4/quads';
import {isIterable} from '../../src/is/iterable';
import {isString} from '../../src/is/string';
import {isUInt} from '../../src/is/uint';
import {negativeInteger} from '../../src/negative/integer';
import {positiveInteger} from '../../src/positive/integer';

/**
 * These predicates are type guards, so callers can use the narrowed value without casts.
 * Each test uses the value as the narrowed type, so `tsc -p tests` fails if a guard is lost.
 */
describe('type guard predicates', () => {
	it(`isArray should narrow to an array`, () => {
		const value: unknown = ['a', 'b'];
		expect(isArray(value) ? value.length : -1).toBe(2);
	});

	it(`isString should narrow to string`, () => {
		const value: unknown = 'abc';
		expect(isString(value) ? value.toUpperCase() : null).toBe('ABC');
	});

	it(`isIterable should narrow to an iterable`, () => {
		const value: unknown = new Set([1, 2]);
		const items = isIterable(value) && Symbol.iterator in value ? [...value] : [];
		expect(items).toEqual([1, 2]);
	});

	it(`isUInt should narrow to number`, () => {
		const value: unknown = 4;
		expect(isUInt(value) ? value + 1 : null).toBe(5);
	});

	it(`positiveInteger should narrow to number`, () => {
		const value: unknown = 0;
		expect(positiveInteger(value) ? value.toFixed(1) : null).toBe('0.0');
	});

	it(`negativeInteger should narrow to number`, () => {
		const value: unknown = -3;
		expect(negativeInteger(value) ? Math.abs(value) : null).toBe(3);
	});

	it(`isIpv4Quads should narrow to string`, () => {
		const value: unknown = '10.0.0.1';
		expect(isIpv4Quads(value) ? value.split('.').length : null).toBe(4);
	});
});
