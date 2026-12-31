
import {type LogLike} from '@toreda/shared-types';
import {Tracer} from '../../tracer';
import {type SchemaData} from '../data';
import {type SchemaFieldValueType} from '../field/value/type';
import {type SchemaVerifyFlags} from './flags';

/**
 * Params needed to perform verification on a single schema field.
 *
 * @category Schema Fields
 */
export interface SchemaVerifyField<DataT = unknown> {
	fieldId: string;
	valueType: SchemaFieldValueType<DataT>;
	tracer: Tracer;
	data: DataT | SchemaData<DataT> | DataT[] | SchemaData<DataT>[];
	base: LogLike;
	flags?: SchemaVerifyFlags;
}
