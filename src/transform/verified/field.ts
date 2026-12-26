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

import {Fate} from '@toreda/fate';
import {type LogLike} from '@toreda/shared-types';
import {type TransformedField} from '../../transformed/field';
import {type VerifiedSchemaField} from '../../verified/schema/field';
import {schemaError} from '../../schema/error';
import {transformVerifiedPath, transformVerifiedState, transformVerifiedValue} from './value';

/**
 * Transform one verified field value for schema output.
 *
 * @remarks
 * Verified schema output (child schema values) becomes a plain object. Arrays are
 * copied and their items transformed. All other values are returned as-is, including
 * objects and `Map` field values, which are NOT copied.
 *
 * A `Map` is only transformed to an object when created by `schemaVerifiedMk`, as the
 * maps returned by `schema.verify` are.
 *
 * @param id		Field name. Used in error codes and log messages.
 * @param data		Verified field value.
 * @param base		Logger for transform errors.
 *
 * @category Schema Transforms
 */
export async function transformVerifiedField<DataT = unknown, TransformedT = unknown>(
	id: string,
	data: VerifiedSchemaField<DataT>,
	base: LogLike
): Promise<Fate<TransformedField<TransformedT>>> {
	const fate = new Fate<TransformedField<TransformedT>>();
	const state = transformVerifiedState([id]);

	try {
		const transformed = transformVerifiedValue(data, state);

		if (state.errorCode) {
			base?.error(`Error in schema output transform ${id}: ${state.errorCode}`);
			return fate.setErrorCode(state.errorCode);
		}

		// Values are verified as DataT. The default transform outputs them unchanged,
		// which is only correct when TransformedT is the output shape of DataT.
		fate.data = transformed as TransformedField<TransformedT>;

		return fate.setSuccess(true);
	} catch (e: unknown) {
		const msg = e instanceof Error ? e.message : 'unknown_err_type';
		base?.error(`Exception in schema output transform ${id}: ${msg}.`);

		return fate.setErrorCode(
			schemaError('exception', transformVerifiedPath(state.path), 'transformVerifiedField')
		);
	}
}
