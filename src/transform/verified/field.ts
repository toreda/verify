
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
