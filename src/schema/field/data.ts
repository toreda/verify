
import {Block} from '../../block';
import {Statement} from '../../statement';
import {type SchemaFieldType} from './type';

/**
 * @category Schema Fields
 */
export interface SchemaFieldData<DataT = unknown> {
	name: keyof DataT;
	types: SchemaFieldType<DataT> | SchemaFieldType<DataT>[];
	type?: SchemaFieldType<DataT>;
	defaultValue?: unknown;
	rules?: Block<Statement<DataT>>[];
}
