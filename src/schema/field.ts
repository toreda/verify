
import {Ruleset} from '../ruleset';
import {type SchemaFieldData} from './field/data';
import {type SchemaFieldType} from './field/type';

/**
 * Properties for a single schema field.
 *
 * @category Schema Fields
 */
export class SchemaField<InputT = unknown> {
	public readonly name: string;
	public readonly key: keyof InputT;
	public readonly types: SchemaFieldType<InputT>[];
	public readonly defaultValue: unknown;
	public readonly ruleset: Ruleset<InputT>;

	constructor(data: SchemaFieldData<InputT>) {
		this.key = data.name;
		this.name = data.name.toString();
		this.ruleset = new Ruleset<InputT>();

		if (Array.isArray(data.rules)) {
			this.ruleset.add(...data.rules);
		}

		if (Array.isArray(data.types)) {
			// Copy so adding `data.type` below doesn't change the caller's array.
			this.types = [...data.types];
		} else if (typeof data.types === 'string') {
			this.types = [data.types];
		} else {
			this.types = [];
		}

		// Convenience for cases where it makes more sense to see 'type' than 'types'
		// with a string value.
		if (typeof data.type === 'string') {
			this.types.push(data.type);
		}

		this.defaultValue = typeof data.defaultValue !== 'undefined' ? data.defaultValue : undefined;
	}
}
