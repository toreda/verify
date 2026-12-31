import {type BaseObject} from '@toreda/shared-types';

/**
 * Determine if value supports sync or async iteration, like strings, arrays, maps, sets,
 * and generators.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isIterable(value: unknown): value is Iterable<unknown> | AsyncIterable<unknown> {
	if (typeof value === 'string') {
		return true;
	}

	// Other primitives can't be iterated. `in` throws for them.
	if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
		return false;
	}

	let result: boolean = false;
	const o = value as BaseObject;
	try {
		if (Symbol.iterator in o) {
			result = true;
		} else if (Symbol.asyncIterator in o) {
			result = true;
		}
	} catch (e: unknown) {
		const msg = e instanceof Error ? e.message : 'non-exception error';
		console.error(`isIterable threw: ${msg}`);
		result = false;
	}

	return result;
}
