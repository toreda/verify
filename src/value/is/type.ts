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

import {schemaFieldValueType} from '../../schema/field/value/type';
import {verifySchemaFieldContent} from '../../verify/schema/field/content';

/** Types which can be checked. Built-in types without a content check aren't included. */
const SUPPORTED_TYPES: ReadonlySet<string> = new Set<string>([
	'array',
	'bigint',
	'BigInt',
	'boolean',
	'dbl',
	'double',
	'float',
	'function',
	'int',
	'iterable',
	'null',
	'number',
	'object',
	'string',
	'symbol',
	'time',
	'uint',
	'undefined',
	'url'
]);

/**
 * Determine if `typeName` is a type `valueIsType` can check.
 * @param typeName		Type name including any array `[]` and optional `?` operators.
 *
 * @category Matcher Predicate Functions
 */
export function valueTypeSupported(typeName: unknown): typeName is string {
	const type = schemaFieldValueType(typeName as string);
	if (!type) {
		return false;
	}

	return type.mustBeArray || type.allowUndefined
		? valueTypeSupported(type.typeId)
		: SUPPORTED_TYPES.has(type.typeId);
}

/**
 * Determine if value matches the named type. Uses the same type names and operators as
 * schema fields, and also supports `array`, `function`, `object`, and `symbol`.
 * @param value
 * @param typeName		Type name. `type[]` requires every array item to match `type`. `type?` also
 *						matches `undefined`.
 *
 * @category Matcher Predicate Functions
 */
export function valueIsType(value: unknown, typeName: string): boolean {
	const type = schemaFieldValueType(typeName);
	if (!type) {
		return false;
	}

	if (type.allowUndefined && value === undefined) {
		return true;
	}

	if (type.mustBeArray) {
		if (!Array.isArray(value)) {
			return false;
		}

		// Not `every`, which skips empty slots in sparse arrays.
		for (const item of value) {
			if (!valueIsType(item, type.typeId)) {
				return false;
			}
		}

		return true;
	}

	if (type.allowUndefined) {
		return valueIsType(value, type.typeId);
	}

	switch (type.typeId) {
		case 'array':
			return Array.isArray(value);
		case 'function':
		case 'symbol':
			return typeof value === type.typeId;
		case 'object':
			return typeof value === 'object' && value !== null && !Array.isArray(value);
		default:
			return verifySchemaFieldContent(type.typeId, value);
	}
}
