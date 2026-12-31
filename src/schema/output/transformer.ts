
import {Fate} from '@toreda/fate';
import {type LogLike} from '@toreda/shared-types';
import {type SchemaVerified} from '../verified';
import {type Tracer} from '../../tracer';

/**
 * Transform schema parser output.
 *
 * @param mapped		Verified schema output.
 * @param base			Logger for transform errors.
 * @param tracer		Path to the schema being transformed. Use it as the entity in
 *						error codes so they include the schema path.
 *
 * @category Schema Transforms
 */
export type SchemaOutputTransformer<DataT, TransformedT> = (
	mapped: SchemaVerified<DataT> | null,
	base: LogLike,
	tracer?: Tracer
) => Promise<Fate<TransformedT | null>>;
