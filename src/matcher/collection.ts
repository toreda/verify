import {type BlockInit} from '../block/init';
import {collectionItems, collectionSize, isCollection} from '../collection';
import {isNumberComparable} from '../is/number/comparable';
import {type MatcherFactory} from './factory';
import {type MatcherElement} from './for';
import {matcherMk, type MatcherSpec} from './mk';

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
			supports: isCollection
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
			supports: isCollection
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
			supports: isCollection
		};
	});
}

function sizeMatcher<InputT>(
	init: BlockInit<InputT>,
	name: string,
	test: (size: number, n: number) => boolean
): MatcherFactory<InputT, [n: number]> {
	return matcherMk(init, (n: number): MatcherSpec => ({
		name: name,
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
	return sizeMatcher(init, 'atLeast', (size, n) => size >= n);
}

/**
 * Collection contains at most `n` elements.
 * @category Matchers
 */
export function matcherMkAtMost<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [n: number]> {
	return sizeMatcher(init, 'atMost', (size, n) => size <= n);
}

/**
 * Collection contains exactly `n` elements.
 * @category Matchers
 */
export function matcherMkExactly<InputT>(init: BlockInit<InputT>): MatcherFactory<InputT, [n: number]> {
	return sizeMatcher(init, 'exactly', (size, n) => size === n);
}
