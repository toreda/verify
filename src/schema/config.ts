import {booleanValue} from '../boolean/value';
import type {SchemaOptions} from './options';

/**
 *
 * @category Schemas
 */
export class SchemaConfig {
	/** Fail verification for input keys without a matching schema field. */
	public readonly strict: boolean;

	constructor(options?: SchemaOptions) {
		this.strict = booleanValue(false, options?.strict) ?? false;
	}
}
