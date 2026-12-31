import {type CustomSchema, type CustomTypeVerifier, type SchemaCustom} from '../schema/custom';
import {isTypeName} from '../type/name';

/**
 * Custom types registered with a schema.
 */
export class CustomTypes {
	public readonly schemas: ReadonlyMap<string, CustomSchema>;
	public readonly verifiers: ReadonlyMap<string, CustomTypeVerifier>;

	/**
	 * @throws Error when a type name is invalid, or a type isn't a schema or verifier function.
	 */
	constructor(schemaName: string, custom?: SchemaCustom | null) {
		const schemas = new Map<string, CustomSchema>();
		const verifiers = new Map<string, CustomTypeVerifier>();

		for (const [name, schema] of Object.entries(custom?.schemas ?? {})) {
			this.checkName(schemaName, name, schemas, verifiers);
			if (typeof schema?.verifyAt !== 'function') {
				throw new Error(`Schema '${schemaName}' custom type '${name}' is not a schema.`);
			}
			schemas.set(name, schema);
		}

		for (const [name, verifier] of Object.entries(custom?.verifiers ?? {})) {
			this.checkName(schemaName, name, schemas, verifiers);
			if (typeof verifier !== 'function') {
				throw new Error(`Schema '${schemaName}' custom type '${name}' is not a verifier function.`);
			}
			verifiers.set(name, verifier);
		}

		this.schemas = schemas;
		this.verifiers = verifiers;
	}

	public has(name: string): boolean {
		return this.schemas.has(name) || this.verifiers.has(name);
	}

	private checkName(
		schemaName: string,
		name: string,
		schemas: Map<string, unknown>,
		verifiers: Map<string, unknown>
	): void {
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

		if (schemas.has(name) || verifiers.has(name)) {
			throw new Error(`${prefix} is registered more than once.`);
		}
	}
}
