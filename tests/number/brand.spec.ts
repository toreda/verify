import {isDivisibleBy} from '../../src/is/divisible/by';
import {isInt} from '../../src/is/int';
import {isNegativeInt} from '../../src/is/negative/int';
import {isPositiveInt} from '../../src/is/positive/int';
import {isNumber} from '../../src/is/number';
import {isNumberComparable} from '../../src/is/number/comparable';
import {isPrimeInt} from '../../src/is/prime/int';
import {isUInt} from '../../src/is/uint';
import {
	type ComparableNumber,
	type FiniteNumber,
	type Int,
	type NegativeInt,
	type PositiveInt,
	type PrimeInt,
	type UInt
} from '../../src/number/brand';

/**
 * Number guards return branded types. These tests are checked by `tsc -p tests`: they fail to
 * compile if a guard narrows a `false` result to `never`, or if the brand hierarchy breaks.
 */
describe('branded number guards', () => {
	const takesComparable = (value: ComparableNumber): number => value;
	const takesFinite = (value: FiniteNumber): number => value;
	const takesInt = (value: Int): number => value;
	const takesUInt = (value: UInt): number => value;
	const takesNumber = (value: number): number => value;

	describe('false results keep the number type', () => {
		const guards: [string, (value: unknown) => boolean][] = [
			['isInt', isInt],
			['isUInt', isUInt],
			['isPositiveInt', isPositiveInt],
			['isNegativeInt', isNegativeInt],
			['isPrimeInt', isPrimeInt]
		];

		for (const [name, guard] of guards) {
			it(`${name} should return false for 1.5 at runtime`, () => {
				expect(guard(1.5)).toBe(false);
			});
		}

		it(`should leave a number usable after a false result`, () => {
			const value: number = -1.5;

			// Each branch uses `value` as a number. With `value is number` guards, these
			// branches narrowed `value` to `never` and didn't compile.
			if (!isInt(value)) {
				expect(value.toFixed(1)).toBe('-1.5');
			}
			if (!isUInt(value)) {
				expect(Math.abs(value)).toBe(1.5);
			}
			if (!isPositiveInt(value)) {
				expect(value + 1).toBe(-0.5);
			}
			if (!isNegativeInt(value)) {
				expect(value * 2).toBe(-3);
			}
			if (!isPrimeInt(value)) {
				expect(value < 0).toBe(true);
			}
			if (!isDivisibleBy(value, 2)) {
				expect(value.toFixed(0)).toBe('-2');
			}
		});

		it(`should leave NaN usable as a number after isNumber returns false`, () => {
			const value: number = NaN;

			if (!isNumber(value)) {
				expect(Number.isNaN(value)).toBe(true);
			}
		});
	});

	describe('true results narrow to the brand', () => {
		it(`should narrow unknown values to their brand`, () => {
			const value: unknown = 7;

			if (isPrimeInt(value)) {
				const prime: PrimeInt = value;
				expect(takesUInt(prime)).toBe(7);
			}
			if (isNumber(value)) {
				expect(takesFinite(value)).toBe(7);
			}
			if (isNumberComparable(value)) {
				expect(takesComparable(value)).toBe(7);
			}
		});

		it(`should narrow positive integers to PositiveInt`, () => {
			const value: unknown = 3;

			if (isPositiveInt(value)) {
				const positive: PositiveInt = value;
				expect(takesUInt(positive)).toBe(3);
			}
		});

		it(`should not accept a UInt where a PositiveInt is expected`, () => {
			const takesPositive = (value: PositiveInt): number => value;
			const zero: unknown = 0;

			if (isUInt(zero)) {
				// @ts-expect-error - a UInt can be 0, which is not positive.
				expect(takesPositive(zero)).toBe(0);
			}
		});

		it(`should narrow negative integers to NegativeInt`, () => {
			const value: unknown = -3;

			if (isNegativeInt(value)) {
				const negative: NegativeInt = value;
				expect(takesInt(negative)).toBe(-3);
			}
		});

		it(`should accept brands where their parent brands and number are expected`, () => {
			const value: unknown = 4;

			if (isUInt(value)) {
				expect(takesInt(value)).toBe(4);
				expect(takesFinite(value)).toBe(4);
				expect(takesComparable(value)).toBe(4);
				expect(takesNumber(value)).toBe(4);
				expect(value + 1).toBe(5);
			}
		});

		it(`should not accept a plain number where a brand is expected`, () => {
			// @ts-expect-error - plain numbers must pass a guard to become Int.
			expect(takesInt(4)).toBe(4);
			// @ts-expect-error - a FiniteNumber is not known to be an Int.
			expect(takesInt(1.5 as FiniteNumber)).toBe(1.5);
			// @ts-expect-error - a ComparableNumber is not known to be finite.
			expect(takesFinite(Infinity as ComparableNumber)).toBe(Infinity);
		});
	});
});
