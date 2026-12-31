import {type BlockInit} from '../block/init';
import {greaterThan} from '../greater/than';
import {greaterThanOrEqualTo} from '../greater/than/or/equal/to';
import {isBetween} from '../is/between';
import {isDivisibleBy} from '../is/divisible/by';
import {isEven} from '../is/even';
import {isInt} from '../is/int';
import {isNegativeInt} from '../is/negative/int';
import {isNumber} from '../is/number';
import {isNumberComparable} from '../is/number/comparable';
import {isOdd} from '../is/odd';
import {isPositiveInt} from '../is/positive/int';
import {isUInt} from '../is/uint';
import {lessThan} from '../less/than';
import {lessThanOrEqualTo} from '../less/than/or/equal/to';
import {type MatcherFactory} from './factory';
import {matcherMk} from './mk';
import {matcherTarget} from './target';

/**
 * Value is a finite number greater than `right`. Checks the target property instead when the
 * block has one, like `has.length`.
 * @category Matchers
 */
export function matcherMkGreaterThan<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [right: number]> {
	return matcherMk(init, (right: number) => ({
		name: '>',
		fn: (value) => greaterThan(matcherTarget(init.tracer, value), right),
		params: [right],
		argsValid: isNumberComparable(right)
	}));
}

/**
 * Value is a finite number greater than or equal to `right`.
 * @category Matchers
 */
export function matcherMkGreaterThanOrEqualTo<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [right: number]> {
	return matcherMk(init, (right: number) => ({
		name: '>=',
		fn: (value) => greaterThanOrEqualTo(matcherTarget(init.tracer, value), right),
		params: [right],
		argsValid: isNumberComparable(right)
	}));
}

/**
 * Value is a finite number less than `right`.
 * @category Matchers
 */
export function matcherMkLessThan<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [right: number]> {
	return matcherMk(init, (right: number) => ({
		name: '<',
		fn: (value) => lessThan(matcherTarget(init.tracer, value), right),
		params: [right],
		argsValid: isNumberComparable(right)
	}));
}

/**
 * Value is a finite number less than or equal to `right`.
 * @category Matchers
 */
export function matcherMkLessThanOrEqualTo<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [right: number]> {
	return matcherMk(init, (right: number) => ({
		name: '<=',
		fn: (value) => lessThanOrEqualTo(matcherTarget(init.tracer, value), right),
		params: [right],
		argsValid: isNumberComparable(right)
	}));
}

/**
 * Value is a finite number greater than `min` and less than `max`.
 * @category Matchers
 */
export function matcherMkBetween<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [min: number, max: number]> {
	return matcherMk(init, (min: number, max: number) => ({
		name: 'between',
		fn: (value) => isBetween(matcherTarget(init.tracer, value), min, max),
		params: [min, max],
		argsValid: isNumberComparable(min) && isNumberComparable(max)
	}));
}

/**
 * Value divides evenly by `by`. `0` and non-finite numbers are invalid arguments.
 * @category Matchers
 */
export function matcherMkDivisibleBy<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [by: number]> {
	return matcherMk(init, (by: number) => ({
		name: 'divisible by',
		fn: (value) => isDivisibleBy(value, by),
		params: [by],
		argsValid: isNumber(by) && by !== 0
	}));
}

/**
 * Value is an even integer.
 * @category Matchers
 */
export function matcherMkEven<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'even', fn: isEven}));
}

/**
 * Value is an odd integer.
 * @category Matchers
 */
export function matcherMkOdd<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'odd', fn: isOdd}));
}

/**
 * Value is an integer.
 * @category Matchers
 */
export function matcherMkInt<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'int', fn: isInt}));
}

/**
 * Value is an integer that is `0` or greater.
 * @category Matchers
 */
export function matcherMkUInt<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'uint', fn: isUInt}));
}

/**
 * Value is an integer greater than `0`.
 * @category Matchers
 */
export function matcherMkPositiveInt<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'positiveInt', fn: isPositiveInt}));
}

/**
 * Value is an integer less than `0`.
 * @category Matchers
 */
export function matcherMkNegativeInt<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'negativeInt', fn: isNegativeInt}));
}

/**
 * Value is `NaN`. Other number matchers treat `NaN` as unusable, so use this to check for it on
 * purpose.
 * @category Matchers
 */
export function matcherMkNaN<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({
		name: 'NaN',
		fn: (value) => typeof value === 'number' && Number.isNaN(value)
	}));
}
