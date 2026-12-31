import {
	type CustomSchema,
	type CustomTypeVerifier,
	type SchemaCustom,
	type SchemaEnumValue
} from '../schema/custom';
import {Ruleset} from '../ruleset';
import {isTypeName, type TypeName} from '../type/name';

/**
 * Custom type that narrows a built-in type, ready to verify values.
 */
export interface CustomTypeDef {
	readonly base: TypeName;
	readonly ruleset: Ruleset<unknown>;
	readonly verify: CustomTypeVerifier | null;
}

/**
 * Custom types registered with a schema.
 */
export class CustomTypes {
	public readonly schemas: ReadonlyMap<string, CustomSchema>;
	public readonly verifiers: ReadonlyMap<string, CustomTypeVerifier>;
	/** Allowed values of each enum. */
	public readonly enums: ReadonlyMap<string, ReadonlySet<SchemaEnumValue>>;
	/** Types that narrow a built-in type. */
	public readonly types: ReadonlyMap<string, CustomTypeDef>;

	/**
	 * @throws Error when a type name is invalid, a type isn't a schema or verifier function, or an
	 * enum isn't a non-empty list of strings, numbers, booleans, or bigints.
	 */
	constructor(schemaName: string, custom?: SchemaCustom | null) {
		const schemas = new Map<string, CustomSchema>();
		const verifiers = new Map<string, CustomTypeVerifier>();
		const enums = new Map<string, ReadonlySet<SchemaEnumValue>>();
		const types = new Map<string, CustomTypeDef>();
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

		for (const [name, type] of Object.entries(custom?.types ?? {})) {
			this.checkName(schemaName, name, names);
			types.set(name, this.mkType(schemaName, name, type));
		}

		this.schemas = schemas;
		this.verifiers = verifiers;
		this.enums = enums;
		this.types = types;
	}

	public has(name: string): boolean {
		return (
			this.schemas.has(name) || this.verifiers.has(name) || this.enums.has(name) || this.types.has(name)
		);
	}

	private mkType(schemaName: string, name: string, type: unknown): CustomTypeDef {
		const prefix = `Schema '${schemaName}' custom type '${name}'`;
		const def = type as {base?: unknown; rules?: unknown; verify?: unknown} | null;

		if (typeof def !== 'object' || def === null) {
			throw new Error(`${prefix} is not a type definition with a base.`);
		}

		if (typeof def.base !== 'string' || !isTypeName(def.base)) {
			throw new Error(`${prefix} base must be a built-in type name, like 'string'.`);
		}

		if (def.rules !== undefined && !Array.isArray(def.rules)) {
			throw new Error(`${prefix} rules must be a list.`);
		}

		if (def.verify !== undefined && typeof def.verify !== 'function') {
			throw new Error(`${prefix} verify is not a function.`);
		}

		const ruleset = new Ruleset<unknown>();
		if (Array.isArray(def.rules)) {
			ruleset.add(...(def.rules as Parameters<Ruleset<unknown>['add']>));
		}

		return {
			base: def.base,
			ruleset: ruleset,
			verify: (def.verify as CustomTypeVerifier | undefined) ?? null
		};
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
