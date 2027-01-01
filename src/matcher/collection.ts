import {type BlockInit} from '../block/init';
import {collectionItems, collectionSize, isCollection} from '../collection';
import {isNumberComparable} from '../is/number/comparable';
import {type MatcherFactory} from './factory';
import {type MatcherElement} from './for';
import {matcherMk, type MatcherSpec} from './mk';
import {
	isJsonPrimitive,
	jsonAll,
	type JsonInterval,
	type JsonValueType,
	type MatcherJson,
	matcherJsonSize
} from './json';

/**
 * Describes a `contains` matcher. Only arrays are collections in JSON: other values fail, even
 * with `not`. Elements are compared like `Set` items, so objects in the list only match
 * themselves, and parsed input never has them.
 * @param describe		Matcher JSON for an array, given the JSON primitives in the list and
 * 						whether the list has other values.
 */
function containsJson(
	listed: ReadonlySet<unknown>,
	describe: (values: unknown[], hasOther: boolean) => MatcherJson
): (type: JsonValueType) => MatcherJson {
	return (type) => {
		if (type !== 'array') {
			return {schema: false, exact: true, unsupported: true};
		}

		const values = [...listed].filter(isJsonPrimitive);
		return describe(values, values.length < listed.size);
	};
}

function jsonOneOf(values: unknown[]): Record<string, unknown> {
	return values.length === 1 ? {const: values[0]} : {enum: values};
}

// `contains` matchers check the elements of an array, `Set`, or `Map`. `Map` elements are its
// values. Elements are compared like `Set` items, so objects only match themselves. A list
// containing `NaN` is almost always a value that became `NaN` by mistake, so it's an invalid
// argument. Use `is.NaN()` to check for `NaN` on purpose.

function listArgs(list: unknown): {listed: Set<unknown>; argsValid: boolean} {
	const listed = new Set<unknown>(Array.isArray(list) ? list : []);

	return {listed: listed, argsValid: Array.isArray(list) && !listed.has(NaN)};
}

/**
 * Collection contains at least one listed element.
 * @category Matchers
 */
export function matcherMkOneOf<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [list: readonly MatcherElement<InputT>[]]> {
	return matcherMk(init, (list: readonly MatcherElement<InputT>[]): MatcherSpec => {
		const {listed, argsValid} = listArgs(list);

		return {
			name: 'oneOf',
			fn: (value): boolean => {
				for (const item of collectionItems(value) ?? []) {
					if (listed.has(item)) {
						return true;
					}
				}

				return false;
			},
			params: [list],
			argsValid: argsValid,
			supports: isCollection,
			json: containsJson(listed, (values) =>
				values.length === 0
					? {schema: false, exact: true}
					: {schema: {contains: jsonOneOf(values)}, exact: true}
			)
		};
	});
}

/**
 * Collection contains every listed element. Passes for an empty list.
 * @category Matchers
 */
export function matcherMkAllOf<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [list: readonly MatcherElement<InputT>[]]> {
	return matcherMk(init, (list: readonly MatcherElement<InputT>[]): MatcherSpec => {
		const {listed, argsValid} = listArgs(list);

		return {
			name: 'allOf',
			fn: (value): boolean => {
				if (listed.size === 0) {
					return true;
				}

				const missing = new Set<unknown>(listed);
				for (const item of collectionItems(value) ?? []) {
					if (missing.delete(item) && missing.size === 0) {
						return true;
					}
				}

				return false;
			},
			params: [list],
			argsValid: argsValid,
			supports: isCollection,
			json: containsJson(listed, (values, hasOther) =>
				hasOther
					? {schema: false, exact: true}
					: {schema: jsonAll(values.map((value) => ({contains: {const: value}}))), exact: true}
			)
		};
	});
}

/**
 * Collection contains none of the listed elements. Fails when it contains a `NaN` element.
 * @category Matchers
 */
export function matcherMkNoneOf<InputT>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, [list: readonly MatcherElement<InputT>[]]> {
	return matcherMk(init, (list: readonly MatcherElement<InputT>[]): MatcherSpec => {
		const {listed, argsValid} = listArgs(list);

		return {
			name: 'noneOf',
			fn: (value): boolean => {
				for (const item of collectionItems(value) ?? []) {
					if (listed.has(item) || Number.isNaN(item)) {
						return false;
					}
				}

				return true;
			},
			params: [list],
			argsValid: argsValid,
			supports: isCollection,
			json: containsJson(listed, (values) =>
				values.length === 0
					? {schema: true, exact: true}
					: {schema: {items: {not: jsonOneOf(values)}}, exact: true}
			)
		};
	});
}

function sizeMatcher<InputT>(
	init: BlockInit<InputT>,
	name: string,
	test: (size: number, n: number) => boolean,
	interval: (n: number) => JsonInterval
): MatcherFactory<InputT, [n: number]> {
	return matcherMk(init, (n: number): MatcherSpec => ({
		name: name,
		json: (type) => matcherJsonSize(interval(n), type),
		fn: (value): boolean => {
			const size = collectionSize(value);
			return size !== null && test(size, n);
		},
		params: [n],
		argsValid: isNumberComparable(n),
		supports: isCollection
	}));
}

/**
 * Collection contains at least `n` elements.
 * @category Matchers
 */
export function matcherMkAtLeast<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [n: number]> {
	return sizeMatcher(
		init,
		'atLeast',
		(size, n) => size >= n,
		(n) => ({min: n})
	);
}

/**
 * Collection contains at most `n` elements.
 * @category Matchers
 */
export function matcherMkAtMost<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [n: number]> {
	return sizeMatcher(
		init,
		'atMost',
		(size, n) => size <= n,
		(n) => ({max: n})
	);
}

/**
 * Collection contains exactly `n` elements.
 * @category Matchers
 */
export function matcherMkExactly<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [n: number]> {
	return sizeMatcher(
		init,
		'exactly',
		(size, n) => size === n,
		(n) => ({min: n, max: n})
	);
}
