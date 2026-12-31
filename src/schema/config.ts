
import type {Bool} from '@toreda/strong-types';
import type {SchemaOptions} from './options';
import {StrongMap} from '@toreda/strong-types';
import {boolMake} from '@toreda/strong-types';

/**
 *
 * @category Schemas
 */
export class SchemaConfig extends StrongMap {
	public readonly strict: Bool;
	constructor(options?: SchemaOptions) {
		super();

		this.strict = boolMake(false, options?.strict);
	}
}
