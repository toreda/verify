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

import {Fate} from '@toreda/fate';
import {type LogLike} from '@toreda/shared-types';
import {schemaError} from '../schema/error';
import {type SchemaVerified} from '../schema/verified';
import {type Tracer} from '../tracer';
import {transformVerifiedMap, transformVerifiedPath, transformVerifiedState} from './verified/value';

/**
 * Default transformer when one isn't provided to a schema. Transforms the verified
 * output of `schema.verify` into a plain object with one property per field.
 *
 * @remarks
 * Child schema values become nested objects. Arrays are copied and their items
 * transformed. All other values are used as-is, including objects and `Map` field
 * values, which are NOT copied.
 *
 * `input` is always transformed as schema output. A `Map` nested inside `input` is only
 * transformed to an object when created by `schemaVerifiedMk`, as the maps returned by
 * `schema.verify` are. Other nested maps are field values.
 *
 * @param input		Verified schema output. Keys must be strings.
 * @param base		Logger for transform errors.
 * @param tracer	Path to the schema being transformed. Starts the path in error codes.
 *
 * @category Schema Transforms
 */
export async function transformVerified<DataT = unknown, TransformedT = unknown>(
	input: SchemaVerified<DataT> | null,
	base: LogLike,
	tracer?: Tracer
): Promise<Fate<TransformedT | null>> {
	const fate = new Fate<TransformedT | null>();

	if (!base) {
		return fate.setErrorCode(schemaError('missing_argument', 'transformVerified', 'base'));
	}

	if (input === null || input === undefined) {
		return fate.setErrorCode(schemaError('missing_argument', 'transformVerified', 'input'));
	}

	// Strings, arrays, and sets are iterable too, but their items are not fields.
	if (!(input instanceof Map)) {
		return fate.setErrorCode(schemaError('nonmap_argument', 'transformVerified', 'input'));
	}

	const root = typeof tracer?.current === 'function' ? tracer.current() : '';
	const state = transformVerifiedState(root ? [root] : []);

	try {
		const transformed = transformVerifiedMap(input, state);

		if (state.errorCode) {
			base.error(`Error in schema output transform: ${state.errorCode}`);
			return fate.setErrorCode(state.errorCode);
		}

		fate.data = transformed as TransformedT;

		return fate.setSuccess(true);
	} catch (e: unknown) {
		const msg = e instanceof Error ? e.message : 'unknown_err_type';
		fate.error(e);
		base.error(`Exception in schema output transform: ${msg}.`);
		const path = transformVerifiedPath(state.path);

		// The exception message is logged. It's not part of the code because codes must
		// be stable enough to match.
		return fate.setErrorCode(
			path
				? schemaError('exception', path, 'transformVerified')
				: schemaError('exception', 'transformVerified')
		);
	}
}
