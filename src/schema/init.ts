
import {type SchemaFieldData} from './field/data';
import type {SchemaOptions} from './options';
import {type SchemaOutputTransformer} from './output/transformer';
import {type LogLike} from '@toreda/shared-types';
import {type CustomTypesData} from '../custom/types/data';
import {type SchemaData} from './data';

/**
 * Schema Init
 *
 * Parameters needed to create a specific schema object.
 *
 * @category Schemas
 */
export interface SchemaInit<DataT, InputT extends SchemaData<DataT>, TransformedT = InputT> {
	/**
	 * Schema Name
	 */
	name: string;
	/**
	 * Schema Fields
	 *
	 * Details for each field that should be verified.
	 */
	fields: SchemaFieldData<InputT>[];
	/**
	 * Schema Options
	 *
	 * (optional) Flags & options that change verifier behavior.
	 */
	options?: SchemaOptions;
	transformOutput?: SchemaOutputTransformer<DataT, TransformedT | null>;
	/**
	 * Custom Types
	 *
	 * Custom schema types used by this schema.
	 */
	custom?: CustomTypesData<DataT, InputT> | null;
	/**
	 * Base Logger.
	 */
	base: LogLike;
	parentPath?: string[];
}
