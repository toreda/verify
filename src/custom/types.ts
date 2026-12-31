import {
	type CustomSchema,
	type CustomTypeVerifier,
	type SchemaCustom,
	type SchemaEnumValue
} from '../schema/custom';
import {isTypeName} from '../type/name';

/**
 * Custom types registered with a schema.
 */
export class CustomTypes {
	public readonly schemas: ReadonlyMap<string, CustomSchema>;
	public readonly verifiers: ReadonlyMap<string, CustomTypeVerifier>;
	/** Allowed values of each enum. */
	public readonly enums: ReadonlyMap<string, ReadonlySet<SchemaEnumValue>>;

	/**
	 * @throws Error when a type name is invalid, a type isn't a schema or verifier function, or an
	 * enum isn't a non-empty list of strings, numbers, booleans, or bigints.
	 */
	constructor(schemaName: string, custom?: SchemaCustom | null) {
		const schemas = new Map<string, CustomSchema>();
		const verifiers = new Map<string, CustomTypeVerifier>();
		const enums = new Map<string, ReadonlySet<SchemaEnumValue>>();
		const names = new Set<string>();

		for (const [name, schema] of Object.entries(custom?.schemas ?? {})) {
			this.checkName(schemaName, name, names);
			if (typeof schema?.verifyAt !== 'function') {
				throw new Error(`Schema '${schemaName}' custom type '${name}' is not a schema.`);
			}
			schemas.set(name, schema);
		}

		for (const [name, verifier] of Object.entries(custom?.verifiers ?? {})) {
			this.checkName(schemaName, name, names);
			if (typeof verifier !== 'function') {
				throw new Error(`Schema '${schemaName}' custom type '${name}' is not a verifier function.`);
			}
			verifiers.set(name, verifier);
		}

		for (const [name, values] of Object.entries(custom?.enums ?? {})) {
			this.checkName(schemaName, name, names);
			enums.set(name, this.mkEnum(schemaName, name, values));
		}

		this.schemas = schemas;
		this.verifiers = verifiers;
		this.enums = enums;
	}

	public has(name: string): boolean {
		return this.schemas.has(name) || this.verifiers.has(name) || this.enums.has(name);
	}

	private mkEnum(schemaName: string, name: string, values: unknown): ReadonlySet<SchemaEnumValue> {
		const prefix = `Schema '${schemaName}' custom type '${name}'`;

		if (!Array.isArray(values)) {
			throw new Error(`${prefix} is not a list of enum values.`);
		}

		if (values.length === 0) {
			throw new Error(`${prefix} has no enum values.`);
		}

		for (const value of values) {
			// NaN never equals a value, so a NaN entry is almost always a mistake.
			const valid =
				typeof value === 'string' ||
				typeof value === 'boolean' ||
				typeof value === 'bigint' ||
				(typeof value === 'number' && !Number.isNaN(value));

			if (!valid) {
				throw new Error(
					`${prefix} has an invalid enum value. Use strings, numbers, booleans, or bigints.`
				);
			}
		}

		return new Set(values as SchemaEnumValue[]);
	}

	private checkName(schemaName: string, name: string, names: Set<string>): void {
		const prefix = `Schema '${schemaName}' custom type '${name}'`;

		if (name === '') {
			throw new Error(`Schema '${schemaName}' has a custom type with an empty name.`);
		}

		if (isTypeName(name)) {
			throw new Error(`${prefix} has the name of a built-in type.`);
		}

		// Field types are parsed before they are matched. The parser removes these operators,
		// so a name ending with one could never match a field type.
		if (name.endsWith('?') || name.endsWith('[]')) {
			throw new Error(`${prefix} ends with a type operator ('?' or '[]').`);
		}

		if (names.has(name)) {
			throw new Error(`${prefix} is registered more than once.`);
		}

		names.add(name);
	}
}
