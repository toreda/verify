import {mockLog} from '../_util/log';
import {between} from '../../src/between';
import {greaterThan} from '../../src/greater/than';
import {isNumberComparable} from '../../src/is/number/comparable';
import {lessThan} from '../../src/less/than';
import {isInt} from '../../src/is/int';
import {isIntNeg} from '../../src/is/int/neg';
import {isIntPos} from '../../src/is/int/pos';
import {isNumber} from '../../src/is/number';
import {isNumberFinite} from '../../src/is/number/finite';
import {matchesAnyType} from '../../src/matches/one/type';
import {matchesType} from '../../src/matches/type';
import {numberValue} from '../../src/number/value';
import {isPrimeInt} from '../../src/is/prime/int';
import {isUInt} from '../../src/is/uint';
import {negativeInteger} from '../../src/negative/integer';
import {positiveInteger} from '../../src/positive/integer';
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
		['isIntPos', isIntPos],
		['isIntNeg', isIntNeg],
		['isPrimeInt', isPrimeInt],
		['isNumber', isNumber],
		['isNumberFinite', isNumberFinite],
		['matchesType number', (value) => matchesType(value, 'number')],
		['matchesAnyType number', (value) => matchesAnyType(value, ['number'])],
		['positiveInteger', positiveInteger],
		['negativeInteger', negativeInteger]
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
		['is.integer()', (v) => v.is.integer()],
		['is.positiveInteger()', (v) => v.is.positiveInteger()],
		['is.negativeInteger()', (v) => v.is.negativeInteger()],
		['is.type(number)', (v) => v.is.type('number')],
		['is.type(int)', (v) => v.is.type('int')],
		['is.type(uint)', (v) => v.is.type('uint')],
		['is.type(float)', (v) => v.is.type('float')],
		['is.type(double)', (v) => v.is.type('double')],
		['is.type(int[])', (v) => v.is.type('int[]')],
		['is.type(uint?)', (v) => v.is.type('uint?')]
	];

	describe('rule matchers', () => {
		for (const [name, build] of matchers) {
			for (const [label, value] of NON_FINITE) {
				it(`${name} should fail for ${label}`, async () => {
					const ruleset = new Ruleset<unknown>();
					ruleset.add(build(ruleset.value()));

					const input = name.includes('[]') ? [1, value] : value;
					const result = await ruleset.verify(input);

					expect(result.ok).toBe(false);
					expect(result.data?.outcome).toBe('fail');
				});
			}
		}
	});

	describe('infinite comparison bounds', () => {
		it(`should accept infinite bounds`, async () => {
			expect(greaterThan(5, -Infinity)).toBe(true);
			expect(lessThan(5, Infinity)).toBe(true);
			expect(await between(-Infinity, 5, Infinity)).toBe(true);
			expect(isNumberComparable(Infinity)).toBe(true);
			expect(isNumberComparable(-Infinity)).toBe(true);
		});

		it(`should accept infinite bounds in matchers`, async () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(-Infinity).and.is.lessThan(Infinity));

			expect((await ruleset.verify(5)).ok).toBe(true);
		});

		it(`should still reject an infinite value being compared`, async () => {
			expect(greaterThan(Infinity, 0)).toBe(false);
			expect(lessThan(-Infinity, 0)).toBe(false);
			expect(await between(-Infinity, Infinity, Infinity)).toBe(false);

			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(-Infinity));
			expect((await ruleset.verify(Infinity)).ok).toBe(false);
		});

		it(`should reject NaN bounds`, async () => {
			expect(isNumberComparable(NaN)).toBe(false);
			expect(greaterThan(5, NaN)).toBe(false);
			expect(await between(NaN, 5, 10)).toBe(false);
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
		const base = mockLog();

		for (const type of ['number', 'int', 'uint', 'float', 'double']) {
			for (const [label, value] of NON_FINITE) {
				it(`'${type}' should fail for ${label}`, async () => {
					const schema = new Schema<any, any, any>({
						name: 'S',
						base,
						fields: [{name: 'a', types: [type]}]
					});

					expect((await schema.verify({data: {a: value}, base})).ok).toBe(false);
				});

				it(`'${type}[]' should fail for an array with ${label}`, async () => {
					const schema = new Schema<any, any, any>({
						name: 'S',
						base,
						fields: [{name: 'a', types: [`${type}[]`]}]
					});

					expect((await schema.verify({data: {a: [1, value]}, base})).ok).toBe(false);
				});
			}
		}
	});
});
