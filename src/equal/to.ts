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
 * Determine if left and right are strictly equal without type coercion. Same as `===`,
 * except `NaN` equals `NaN`, and arrays are equal when their items are equal by these rules,
 * including nested arrays. Other objects, like `{}` and `Map`, are only equal to themselves.
 * @param			left
 * @param			right
 *
 * @category Matcher Predicate Functions
 */
export function equalTo(left: unknown, right: unknown): boolean {
	return valuesEqual(left, right, []);
}

/**
 * @param compared		Array pairs being compared by callers, used to stop at circular references.
 */
function valuesEqual(left: unknown, right: unknown, compared: [unknown[], unknown[]][]): boolean {
	if (left === right || (Number.isNaN(left) && Number.isNaN(right))) {
		return true;
	}

	if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
		return false;
	}

	// Arrays that contain themselves would recurse forever. A pair already being compared
	// is equal unless an item outside the cycle is different.
	if (compared.some(([l, r]) => l === left && r === right)) {
		return true;
	}

	compared.push([left, right]);
	for (let i = 0; i < left.length; i++) {
		if (!valuesEqual(left[i], right[i], compared)) {
			compared.pop();
			return false;
		}
	}
	compared.pop();

	return true;
}
