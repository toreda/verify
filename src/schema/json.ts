import {isDataObject} from '../is/data/object';
import {type TypeName} from '../type/name';

/**
 * A JSON Schema document or part of one.
 *
 * @category Schemas
 */
export type JsonSchema = {[key: string]: unknown};

/**
 * JSON Schema versions `schema.toJsonSchema` can write.
 *
 * @category Schemas
 */
export type JsonSchemaTarget = 'draft-2020-12' | 'draft-07';

/**
 * Flags for `schema.toJsonSchema`.
 *
 * @category Schemas
 */
export interface SchemaJsonFlags {
	/**
	 * Whether to describe the input the schema accepts or the output it returns. They differ
	 * for fields with a default value, which are optional in input and always present in output,
	 * and for unknown keys when `strict` is `false`, which input can have and output never does.
	 * @default 'input'
	 */
	io?: 'input' | 'output';
	/**
	 * JSON Schema version to write.
	 * @default 'draft-2020-12'
	 */
	target?: JsonSchemaTarget;
	/**
	 * What to do with a part JSON Schema can't describe, like a `bigint` field, a custom
	 * verifier, or the output of a `transform`. `'fail'` fails with
	 * `json_schema_unsupported:<what>`. `'any'` writes `{}`, which accepts any value.
	 * @default 'fail'
	 */
	unsupported?: 'fail' | 'any';
	/**
	 * What to do with a rule matcher JSON Schema can't describe, like `satisfy` or `is.not.email`.
	 * `'describe'` describes the rest and accepts any value in its place. `'strict'` fails with
	 * `json_schema_unsupported:rule:<matcher>`.
	 * @default 'describe'
	 */
	rules?: 'describe' | 'strict';
}

/** JSON Schema targets, with the URI of each one's meta-schema. */
export const jsonSchemaTargets: Readonly<Record<JsonSchemaTarget, string>> = {
	'draft-2020-12': 'https://json-schema.org/draft/2020-12/schema',
	'draft-07': 'http://json-schema.org/draft-07/schema#'
};

/**
 * JSON Schema for each built-in type name JSON can hold. Types missing here, like `bigint` and
 * `date`, have no JSON value. `array` and `object` are the plain types, without a shape.
 */
export const jsonSchemaTypes: Readonly<Partial<Record<TypeName, JsonSchema>>> = {
	array: {type: 'array'},
	boolean: {type: 'boolean'},
	email: {type: 'string', format: 'email'},
	int: {type: 'integer'},
	isodate: {type: 'string', format: 'date'},
	isodatetime: {type: 'string', format: 'date-time'},
	null: {type: 'null'},
	number: {type: 'number'},
	object: {type: 'object'},
	string: {type: 'string'},
	uint: {type: 'integer', minimum: 0},
	url: {type: 'string', format: 'uri'},
	uuid: {type: 'string', format: 'uuid'}
};

/**
 * Thrown inside conversion for a part JSON Schema can't describe, and turned into a failed
 * result by `toJsonSchema`.
 */
export class JsonSchemaUnsupported extends Error {
	/** What can't be described, like `bigint` or `verifier:slug`. */
	public readonly what: string;
	/** Path label of the part, starting with its schema's name, like `User.id`. */
	public readonly label: string;

	constructor(what: string, label: string) {
		super(`${label} can't be described by JSON Schema: ${what}.`);
		this.what = what;
		this.label = label;
	}
}

/**
 * `true` when `value` can be written as JSON without loss: `null`, a boolean, a string, a finite
 * number, or an array or plain object of those.
 */
export function isJsonValue(value: unknown, depth: number = 0): boolean {
	if (value === null || typeof value === 'boolean' || typeof value === 'string') {
		return true;
	}

	if (typeof value === 'number') {
		return Number.isFinite(value);
	}

	// Default values are caller data. A deep or circular one isn't worth an exception.
	if (depth > 64) {
		return false;
	}

	if (Array.isArray(value)) {
		return value.every((item) => isJsonValue(item, depth + 1));
	}

	if (isDataObject(value) && Object.getPrototypeOf(value) === Object.prototype) {
		return Object.keys(value).every((key) => isJsonValue(value[key], depth + 1));
	}

	return false;
}

/**
 * Name for a schema in `$defs`: its name with characters that need escaping in a `$ref`
 * replaced, and a number added when another schema already has the name.
 */
export function jsonSchemaDefName(name: string, taken: ReadonlySet<string>): string {
	const base = name.replace(/[^A-Za-z0-9_.-]/g, '_') || 'Schema';
	let result = base;

	for (let i = 2; taken.has(result); i++) {
		result = `${base}_${i}`;
	}

	return result;
}
