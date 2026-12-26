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

import {type Transformed} from '../../transformed';
import {isSchemaVerified} from '../../is/schema/verified';
import {schemaError} from '../../schema/error';
import {transformedSet} from '../../transformed/set';

/**
 * State shared by every call in one verified output transform.
 *
 * @category Schema Transforms
 */
export interface TransformVerifiedState {
	/** Arrays and maps containing the value being transformed. Used to find cycles. */
	ancestors: Set<unknown>;
	/** Set by the first failure. Empty while the transform is succeeding. */
	errorCode: string;
	/** Keys and array indexes from the root to the value being transformed. */
	path: (string | number)[];
}

/**
 * Create state for one verified output transform.
 *
 * @param path		Path to the root value being transformed. Used in error codes.
 *
 * @category Schema Transforms
 */
export function transformVerifiedState(path: string[]): TransformVerifiedState {
	return {
		ancestors: new Set<unknown>(),
		errorCode: '',
		path: path
	};
}

/**
 * Create printable path for error codes, e.g. `field.child[2]`.
 *
 * @category Schema Transforms
 */
export function transformVerifiedPath(path: (string | number)[]): string {
	let label = '';

	for (const part of path) {
		if (typeof part === 'number') {
			label += `[${part}]`;
		} else {
			label += label === '' ? part : `.${part}`;
		}
	}

	return label;
}

/**
 * Transform a map of verified fields into an object. Doesn't check whether `data` is
 * tagged as verified schema output.
 *
 * @returns		Transformed object. Not usable when `state.errorCode` is set.
 *
 * @category Schema Transforms
 */
export function transformVerifiedMap(
	data: Map<unknown, unknown>,
	state: TransformVerifiedState
): Transformed | null {
	if (state.ancestors.has(data)) {
		state.errorCode = schemaError('circular_reference', transformVerifiedPath(state.path));
		return null;
	}

	state.ancestors.add(data);
	const transformed: Transformed = {};

	for (const [key, field] of data) {
		// Field names are always strings. Other key types can't be schema output.
		if (typeof key !== 'string') {
			state.errorCode = schemaError('nonstring_field_name', transformVerifiedPath(state.path));
			return null;
		}

		state.path.push(key);
		transformedSet(transformed, key, transformVerifiedValue(field, state));
		if (state.errorCode) {
			return null;
		}
		state.path.pop();
	}

	state.ancestors.delete(data);

	return transformed;
}

/**
 * Transform one verified value. Not async and doesn't create a result object per value
 * because arrays may hold a large number of items.
 *
 * @returns		Transformed value. Not usable when `state.errorCode` is set.
 *
 * @category Schema Transforms
 */
export function transformVerifiedValue(data: unknown, state: TransformVerifiedState): unknown {
	if (isSchemaVerified(data)) {
		return transformVerifiedMap(data, state);
	}

	if (!Array.isArray(data)) {
		return data;
	}

	if (state.ancestors.has(data)) {
		state.errorCode = schemaError('circular_reference', transformVerifiedPath(state.path));
		return null;
	}

	state.ancestors.add(data);
	const items: unknown[] = new Array(data.length);

	for (let i = 0; i < data.length; i++) {
		const item = data[i];
		// Most items are primitives which are used as-is.
		if (item === null || typeof item !== 'object') {
			items[i] = item;
			continue;
		}

		state.path.push(i);
		items[i] = transformVerifiedValue(item, state);
		if (state.errorCode) {
			return null;
		}
		state.path.pop();
	}

	state.ancestors.delete(data);

	return items;
}
