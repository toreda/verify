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

import {type SchemaData} from '../../../schema/data';

/**
 * Perform basic tests to determine if `value` is safe to perform `SchemaData`
 * operations on and provides type hint.
 * @param value
 *
 * @category Schemas
 */
export function isSchemaDataObject<DataT>(
	value: unknown | DataT | SchemaData<DataT>
): value is SchemaData<DataT> {
	if (!value) {
		return false;
	}

	// Arrays are objects, but data objects cannot be an array.
	// Check for arrayness BEFORE checking typeof.
	if (Array.isArray(value)) {
		return false;
	}

	if (typeof value !== 'object') {
		return false;
	}

	// Plain objects and class instances are data objects. Built-in object types
	// like Date, Map, Set, and RegExp have their own tags and are not.
	return Object.prototype.toString.call(value) === '[object Object]';
}
