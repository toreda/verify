import {type SchemaVerifyFlags} from '../schema/verify/flags';
import Defaults from '../defaults';
import {type Resettable} from '@toreda/shared-types';
import {booleanValue} from '../boolean/value';
import {isUInt} from '../is/uint';
import {typeValue} from '../type/value';

/**
 * Get `value` when it is an unsigned integer, otherwise `fallback`.
 */
function uintValue(fallback: number, value: unknown): number {
	return typeValue<number>(isUInt, fallback, value) ?? fallback;
}

/**
 * Settings for one `schema.verify` call, resolved from its flags. Values don't change after
 * construction.
 *
 * @category Schemas
 */
export class SchemaVerifyConfig implements Resettable {
	public readonly failOnEmptyInputObject: boolean;
	public readonly failOnEmptySchema: boolean;
	public readonly minFieldCount: number;
	public readonly maxFieldCount: number;
	public readonly skipFirstTracerChild: boolean;

	constructor(flags?: SchemaVerifyFlags) {
		this.failOnEmptyInputObject =
			booleanValue(Defaults.Schema.FailOnEmptyInputObject, flags?.failOnEmptyInputObject) ??
			Defaults.Schema.FailOnEmptyInputObject;
		this.failOnEmptySchema =
			booleanValue(Defaults.Schema.FailOnEmptySchema, flags?.failOnEmptySchema) ??
			Defaults.Schema.FailOnEmptySchema;
		this.skipFirstTracerChild =
			booleanValue(Defaults.Schema.SkipFirstTracerChild, flags?.skipFirstTracerChild) ??
			Defaults.Schema.SkipFirstTracerChild;
		this.maxFieldCount = uintValue(Defaults.Schema.MaxFieldCount, flags?.maxFieldCount);
		this.minFieldCount = uintValue(Defaults.Schema.MinFieldCount, flags?.minFieldCount);
	}

	/**
	 * Values are set once from flags and never change, so there is nothing to reset. Kept so
	 * the config still satisfies `Resettable`.
	 */
	public reset(): void {}
}
