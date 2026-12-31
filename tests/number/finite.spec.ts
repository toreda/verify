import {isBetween} from '../../src/is/between';
import {greaterThan} from '../../src/greater/than';
import {isNumberComparable} from '../../src/is/number/comparable';
import {lessThan} from '../../src/less/than';
import {isInt} from '../../src/is/int';
import {isNegativeInt} from '../../src/is/negative/int';
import {isPositiveInt} from '../../src/is/positive/int';
import {isNumber} from '../../src/is/number';
import {valueIsType} from '../../src/value/is/type';
import {numberValue} from '../../src/number/value';
import {isPrimeInt} from '../../src/is/prime/int';
import {isUInt} from '../../src/is/uint';
import {Rule} from '../../src/rule';
import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {type Block} from '../../src/block';
import {type Statement} from '../../src/statement';

/**
 * Types narrower than `number` mean a discrete, finite number. `NaN`, `Infinity`, and
 * `-Infinity` are never valid for them.
 */
const NON_FINITE: [string, number][] = [
	['NaN', NaN],
	['Infinity', Infinity],
	['-Infinity', -Infinity]
];

describe('Narrow number types reject non-finite values', () => {
	const predicates: [string, (value: unknown) => boolean][] = [
		['isInt', isInt],
		['isUInt', isUInt],
		['isPositiveInt', isPositiveInt],
		['isNegativeInt', isNegativeInt],
		['isPrimeInt', isPrimeInt],
		['isNumber', isNumber],
		['valueIsType number', (value) => valueIsType(value, 'number')],
		['valueIsType int', (value) => valueIsType(value, 'int')]
	];

	describe('predicates', () => {
		for (const [name, fn] of predicates) {
			for (const [label, value] of NON_FINITE) {
				it(`${name}(${label}) should return false`, () => {
					expect(fn(value)).toBe(false);
				});
			}
		}
	});

	const matchers: [string, (value: Rule<unknown>) => Block<Statement<unknown>>][] = [
		['is.an.int()', (v) => v.is.an.int()],
		['is.a.uint()', (v) => v.is.a.uint()],
		['is.a.positiveInt()', (v) => v.is.a.positiveInt()],
		['is.a.negativeInt()', (v) => v.is.a.negativeInt()],
		['is.type(number)', (v) => v.is.type('number')],
		['is.type(int)', (v) => v.is.type('int')],
		['is.type(uint)', (v) => v.is.type('uint')],
		['is.type(int[])', (v) => v.is.type('int[]')],
		['is.type(uint?)', (v) => v.is.type('uint?')]
	];

	describe('rule matchers', () => {
		for (const [name, build] of matchers) {
			for (const [label, value] of NON_FINITE) {
				it(`${name} should fail for ${label}`, () => {
					const ruleset = new Ruleset<unknown>();
					ruleset.add(build(ruleset.value()));

					const input = name.includes('[]') ? [1, value] : value;
					const result = ruleset.verify(input);

					expect(result.ok).toBe(false);
					expect(result.report.outcome).toBe('fail');
				});
			}
		}
	});

	describe('infinite comparison bounds', () => {
		it(`should accept infinite bounds`, () => {
			expect(greaterThan(5, -Infinity)).toBe(true);
			expect(lessThan(5, Infinity)).toBe(true);
			expect(isBetween(5, -Infinity, Infinity)).toBe(true);
			expect(isNumberComparable(Infinity)).toBe(true);
			expect(isNumberComparable(-Infinity)).toBe(true);
		});

		it(`should accept infinite bounds in matchers`, () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(-Infinity).and.is.lessThan(Infinity));

			expect(ruleset.verify(5).ok).toBe(true);
		});

		it(`should still reject an infinite value being compared`, () => {
			expect(greaterThan(Infinity, 0)).toBe(false);
			expect(lessThan(-Infinity, 0)).toBe(false);
			expect(isBetween(Infinity, -Infinity, Infinity)).toBe(false);

			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(-Infinity));
			expect(ruleset.verify(Infinity).ok).toBe(false);
		});

		it(`should reject NaN bounds`, () => {
			expect(isNumberComparable(NaN)).toBe(false);
			expect(greaterThan(5, NaN)).toBe(false);
			expect(isBetween(5, NaN, 10)).toBe(false);
		});
	});

	describe('value helpers', () => {
		for (const [label, value] of NON_FINITE) {
			it(`numberValue should return fallback for ${label}`, () => {
				expect(numberValue(5, value)).toBe(5);
			});
		}
	});

	describe('schema field types', () => {
		for (const type of ['number', 'int', 'uint'] as const) {
			for (const [label, value] of NON_FINITE) {
				it(`'${type}' should fail for ${label}`, () => {
					const schema = new Schema({name: 'S', fields: {a: type}});

					expect(schema.verify({a: value}).ok).toBe(false);
				});

				it(`'${type}[]' should fail for an array with ${label}`, () => {
					const schema = new Schema({name: 'S', fields: {a: `${type}[]`}});

					expect(schema.verify({a: [1, value]}).ok).toBe(false);
				});
			}
		}
	});
});
