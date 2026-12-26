/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2027 Toreda, Inc.
 *
 *	Permission is hereby granted, free of charge, to any person obtaining a copy
 *	of this software and associated documentation files (the "Software"), to deal
 *	in the Software without restriction, including without limitation the rights
 *	to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *	copies of the Software, and to permit persons to whom the Software is
 *	furnished to do so, subject to the following conditions:

 * 	The above copyright notice and this permission notice shall be included in all
 * 	copies or substantial portions of the Software.
 *
 * 	THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *	IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *	FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * 	AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *	LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *	OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * 	SOFTWARE.
 *
 */

/**
 * Values whose contents are checked by `contains` rules.
 *
 * @category Matcher Predicate Functions
 */
export type Collection = readonly unknown[] | ReadonlySet<unknown> | ReadonlyMap<unknown, unknown>;

/**
 * Determine if value is an array, `Set`, or `Map`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isCollection(value: unknown): value is Collection {
	return Array.isArray(value) || value instanceof Set || value instanceof Map;
}

/**
 * Get the elements in a collection. `Map` elements are its values, not its keys.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function collectionItems(value: Collection): Iterable<unknown> {
	return value instanceof Map ? value.values() : (value as Iterable<unknown>);
}

/**
 * Get the number of elements in a collection.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function collectionSize(value: Collection): number {
	return 'size' in value ? value.size : value.length;
}
