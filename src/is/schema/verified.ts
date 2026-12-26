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

import {type SchemaVerified} from '../../schema/verified';

/**
 * Property key which tags maps created by `schemaVerifiedMk`. Registered globally so the
 * tag is recognized when more than one copy of the package is loaded.
 *
 * @category Schemas
 */
export const schemaVerifiedTag: unique symbol = Symbol.for('@toreda/verify:schemaVerified');

/**
 * Check whether `value` is verified schema output created by `schemaVerifiedMk`.
 *
 * @remarks
 * Tells verified schema output apart from a `Map` which is a verified field value,
 * e.g. the value of an `iterable` field.
 *
 * @param value
 *
 * @category Schemas
 */
export function isSchemaVerified<VerifiedT = unknown>(value: unknown): value is SchemaVerified<VerifiedT> {
	return value instanceof Map && (value as {[schemaVerifiedTag]?: unknown})[schemaVerifiedTag] === true;
}
