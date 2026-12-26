/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2026 Toreda, Inc.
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
 * Determine if value has the named property, even when the property's value is `undefined`.
 * Includes properties inherited from a class, like getters. Ignores the ones every object
 * has, like `toString`, unless value defines its own.
 * @param value
 * @param name
 *
 * @category Matcher Predicate Functions
 */
export function hasProperty(value: unknown, name: PropertyKey): boolean {
	if (value === undefined || value === null) {
		return false;
	}

	if (Object.hasOwn(value, name)) {
		return true;
	}

	let curr: unknown = Object.getPrototypeOf(value);
	while (curr !== null && curr !== undefined && !isRootPrototype(curr)) {
		if (Object.hasOwn(curr, name)) {
			return true;
		}

		curr = Object.getPrototypeOf(curr);
	}

	return false;
}

/**
 * Not compared to `Object.prototype` because objects created in another realm, like an
 * iframe or `vm` context, have a different one.
 */
function isRootPrototype(value: object): boolean {
	return Object.getPrototypeOf(value) === null && Object.hasOwn(value, 'isPrototypeOf');
}

/**
 * Determine if value can be used as a property name: a string, number, or symbol.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isPropertyKey(value: unknown): value is PropertyKey {
	return typeof value === 'string' || typeof value === 'number' || typeof value === 'symbol';
}
