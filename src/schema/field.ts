import {Ruleset} from '../ruleset';
import {typeSpecParse, type TypeSpecParsed} from '../type/spec/parse';
import {type SchemaFieldConfig, type SchemaFieldSpec, type SchemaFieldTypes} from './fields';

/**
 * Schema field created from its definition.
 *
 * @category Schemas
 */
export class SchemaField {
	public readonly name: string;
	/** Field type specs as written. */
	public readonly types: readonly string[];
	/** Parsed type specs. `null` for specs which can't be parsed. */
	public readonly parsed: readonly (TypeSpecParsed | null)[];
	public readonly defaultValue: unknown;
	public readonly ruleset: Ruleset<unknown>;
	/** `true` when the field can be absent from input. */
	public readonly optional: boolean;
	/** Message for this field's errors in place of the default messages. `null` when not set. */
	public readonly message: string | null;
	/** Inline fields of the field's `object` type, as written. `undefined` when not set. */
	public readonly nestedFields: unknown;
	/** Schema of the field's `object` type, as written. `undefined` when not set. */
	public readonly nestedSchema: unknown;
	/** Spec of each value when the field's `object` type is a record, as written. */
	public readonly recordValues: unknown;
	/** Spec of each item when the field's `array` type is a tuple, as written. */
	public readonly tupleItems: unknown;

	constructor(name: string, spec: SchemaFieldSpec<string>) {
		this.name = name;
		this.ruleset = new Ruleset<unknown>();

		const isConfig = typeof spec === 'object' && spec !== null && !Array.isArray(spec);
		const config = (
			isConfig ? spec : {types: spec as SchemaFieldTypes<string>}
		) as SchemaFieldConfig<string>;
		const types: unknown = config.types;

		if (Array.isArray(types)) {
			this.types = types.filter((type): type is string => typeof type === 'string');
		} else if (typeof types === 'string') {
			this.types = [types];
		} else {
			this.types = [];
		}

		this.parsed = this.types.map((type) => typeSpecParse(type));
		this.optional = this.parsed.some((type) => {
			return type !== null && (type.optional || (type.name === 'undefined' && !type.array));
		});
		this.defaultValue = 'defaultValue' in config ? config.defaultValue : undefined;
		this.message = typeof config.message === 'string' && config.message !== '' ? config.message : null;
		this.nestedFields = config.fields;
		this.nestedSchema = config.schema;
		this.recordValues = config.values;
		this.tupleItems = config.items;

		if (Array.isArray(config.rules)) {
			this.ruleset.add(...config.rules);
		}
	}
}
