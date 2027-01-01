import {type BlockInit} from '../block/init';
import {equalTo} from '../equal/to';
import {hasProperty, isPropertyKey} from '../has/property';
import {isEmail} from '../is/email';
import {isEmpty} from '../is/empty';
import {isIsoDate} from '../is/iso/date';
import {isIsoDateTime} from '../is/iso/date/time';
import {isUuid} from '../is/uuid';
import {isHtml5Tag} from '../is/html5/tag';
import {isIpv4Addr} from '../is/ipv4/addr';
import {isIpv6Addr} from '../is/ipv6/addr';
import {isIterable} from '../is/iterable';
import {isNumberComparable} from '../is/number/comparable';
import {isString} from '../is/string';
import {isTruthy} from '../is/truthy';
import {type Predicate} from '../predicate';
import {type TypeSpec} from '../type/name';
import {valueIsType, valueTypeSupported} from '../value/is/type';
import {valueTypeLabel} from '../value/type/label';
import {type MatcherFactory, type MatcherTypeSpec} from './factory';
import {matcherMk} from './mk';
import {matcherTarget} from './target';

/**
 * Value is strictly equal to `right`, like `===`. Arrays are equal when their items are.
 * Checks the target property instead when the block has one, like `has.length`, which can only
 * equal a number.
 * @category Matchers
 */
export function matcherMkEqualTo<InputT, RightT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [right: RightT]> {
	return matcherMk(init, (right: RightT) => ({
		name: '===',
		fn: (value) => equalTo(matcherTarget(init.tracer, value), right),
		params: [right],
		// Target properties like `length` are numbers, so they can only equal a number.
		argsValid: init.tracer.targetPropName === '' || isNumberComparable(right)
	}));
}

/**
 * Value is one of the listed values. Values are compared like `Set` items, so objects only match
 * themselves. A list containing `NaN` is an invalid argument, like in `contains` matchers.
 * @category Matchers
 */
export function matcherMkIsOneOf<InputT, ItemT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [list: readonly ItemT[]]> {
	return matcherMk(init, (list: readonly ItemT[]) => {
		const isList = Array.isArray(list);
		const listed = new Set<unknown>(isList ? list : []);

		return {
			name: 'oneOf',
			fn: (value) => listed.has(matcherTarget(init.tracer, value)),
			params: [list],
			argsValid: isList && !listed.has(NaN)
		};
	});
}

/**
 * Value is an empty string, array, `Map`, `Set`, binary data, or object without keys.
 * @category Matchers
 */
export function matcherMkEmpty<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({
		name: 'empty',
		fn: (value) => isEmpty(matcherTarget(init.tracer, value))
	}));
}

/**
 * Value matches the type spec, or any member of a union like `'string | null'`. Unsupported
 * type names always fail, even with `not`.
 * @category Matchers
 */
export function matcherMkType<InputT>(init: BlockInit<InputT>): MatcherTypeSpec<InputT> {
	return matcherMk(init, (spec: string) => ({
		name: 'type',
		fn: (value) => valueIsType(value, spec),
		params: [spec],
		argsValid: valueTypeSupported(spec)
	}));
}

/**
 * Value matches at least one of the type specs. Unsupported type names never match. With
 * `not`, they make the matcher always fail.
 * @category Matchers
 */
export function matcherMkAtLeastOneType<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [specs: readonly TypeSpec[]]> {
	return matcherMk(init, (specs: readonly TypeSpec[]) => {
		const isList = Array.isArray(specs);
		const supported = isList ? specs.filter((spec) => valueTypeSupported(spec)) : [];

		return {
			name: 'atLeastOneType',
			fn: (value) => supported.some((spec) => valueIsType(value, spec)),
			params: [specs],
			// Unknown names never match. Under `not` they would always pass, so they're invalid there.
			argsValid: isList && (init.flags?.invertResult !== true || supported.length === specs.length)
		};
	});
}

/**
 * Value is a string the regular expression matches. Like `RegExp.test`, it matches anywhere in
 * the string unless the pattern is anchored with `^` and `$`. Values that aren't strings fail,
 * even with `not`: they aren't converted to strings. A pattern that isn't a `RegExp` is an
 * invalid argument.
 * @category Matchers
 */
export function matcherMkPattern<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [pattern: RegExp]> {
	return matcherMk(init, (pattern: RegExp) => {
		const valid = pattern instanceof RegExp;
		// A copy, so the rule and the caller don't change each other's `lastIndex`. Each check
		// starts at index 0, so `g` and `y` flags give the same result every time.
		const re = valid ? new RegExp(pattern) : null;

		return {
			name: 'pattern',
			fn: (value): boolean => {
				if (re === null || typeof value !== 'string') {
					return false;
				}

				re.lastIndex = 0;
				return re.test(value);
			},
			params: [pattern],
			argsValid: valid,
			supports: isString
		};
	});
}

/**
 * Value passes a custom predicate. The predicate receives the value as `unknown`, because rules
 * can verify any value, and must return a boolean. Any other result, like a promise from an
 * async function or `undefined` from a missing `return`, is an error, so it can't pass, even
 * with `not`. Exceptions it throws are errors too.
 * @param predicate		Returns `true` when the value passes.
 * @param label			(optional) Name used in failure messages. Defaults to the predicate's name.
 * @category Matchers
 */
export function matcherMkSatisfy<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [predicate: Predicate, label?: string]> {
	return matcherMk(init, (predicate: Predicate, label?: string) => {
		const valid = typeof predicate === 'function';
		let name = '';
		if (typeof label === 'string' && label !== '') {
			name = label;
		} else if (valid && predicate.name !== '') {
			name = predicate.name;
		}

		return {
			name: 'satisfy',
			fn: (value): boolean => {
				if (!valid) {
					return false;
				}

				const result: unknown = predicate(value);
				if (typeof result === 'boolean') {
					return result;
				}

				if (typeof (result as {then?: unknown})?.then === 'function') {
					throw new Error('predicate returned a promise, but predicates must be synchronous');
				}

				throw new Error(`predicate returned ${valueTypeLabel(result)} instead of a boolean`);
			},
			params: name === '' ? [] : [name],
			argsValid: valid
		};
	});
}

/**
 * Value supports iteration.
 * @category Matchers
 */
export function matcherMkIterable<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'iterable', fn: isIterable}));
}

/**
 * Value is truthy.
 * @category Matchers
 */
export function matcherMkTruthy<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'truthy', fn: isTruthy}));
}

/**
 * Value is an array.
 * @category Matchers
 */
export function matcherMkArray<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'array', fn: (value) => Array.isArray(value)}));
}

/**
 * Value is a valid HTML5 tag name.
 * @category Matchers
 */
export function matcherMkHtml5Tag<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'html5Tag', fn: isHtml5Tag}));
}

/**
 * Value is a valid IPv4 address.
 * @category Matchers
 */
export function matcherMkIpv4Addr<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'ipv4Addr', fn: isIpv4Addr}));
}

/**
 * Value is an email address, with the same rules as `isEmail`.
 * @category Matchers
 */
export function matcherMkEmail<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'email', fn: isEmail}));
}

/**
 * Value is a UUID, with the same rules as `isUuid`.
 * @category Matchers
 */
export function matcherMkUuid<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'uuid', fn: isUuid}));
}

/**
 * Value is a `YYYY-MM-DD` date string, with the same rules as `isIsoDate`.
 * @category Matchers
 */
export function matcherMkIsoDate<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'isoDate', fn: isIsoDate}));
}

/**
 * Value is an RFC 3339 date and time string, with the same rules as `isIsoDateTime`.
 * @category Matchers
 */
export function matcherMkIsoDateTime<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'isoDateTime', fn: isIsoDateTime}));
}

/**
 * Value is a valid IPv6 address.
 * @category Matchers
 */
export function matcherMkIpv6Addr<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT> {
	return matcherMk(init, () => ({name: 'ipv6Addr', fn: isIpv6Addr}));
}

/**
 * Value has the named property, even when its value is `undefined`.
 * @category Matchers
 */
export function matcherMkHaveProperty<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [name: string]> {
	return matcherMk(init, (name: string) => ({
		name: 'haveProperty',
		fn: (value) => hasProperty(value, name),
		params: [name],
		argsValid: isPropertyKey(name)
	}));
}

/**
 * Value has the named property, and the property matches the type spec, or any member of a
 * union like `'string | null'`.
 * @category Matchers
 */
export function matcherMkHavePropertyWithType<InputT>(
	init: BlockInit<InputT>
): MatcherTypeSpec<InputT, [name: string]> {
	return matcherMk(init, (name: string, spec: string) => ({
		name: 'havePropertyWithType',
		fn: (value) =>
			hasProperty(value, name) && valueIsType((value as Record<PropertyKey, unknown>)[name], spec),
		params: [name, spec],
		argsValid: isPropertyKey(name) && valueTypeSupported(spec)
	}));
}
