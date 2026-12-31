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

		if (Array.isArray(config.rules)) {
			this.ruleset.add(...config.rules);
		}
	}
}
