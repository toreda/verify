
import {type LogLike} from '@toreda/shared-types';
import {Tracer} from '../../tracer';
import {type SchemaVerifyFlags} from './flags';
import {type SchemaData} from '../data';

/**
 * Arguments needed for schema verification.
 *
 * @category Schemas
 */
export interface SchemaVerifyInit<DataT = unknown> {
	/** Optional ID used in printed schema paths. Schema name is used when id not provided. */
	schemaId?: string;
	/** Data to be verified and optionally transformed. */
	data: SchemaData<DataT> | null;
	/** Current path of properties accessed to reach this point. */
	tracer?: Tracer;
	base: LogLike;
	/** Whether schema being processed is a child property of another schema. */
	childSchema?: boolean;
	typeId?: string;
	flags?: SchemaVerifyFlags;
}
