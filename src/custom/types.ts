/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2027 Toreda, Inc.
 *
 *	Permission is hereby granted, free of charge, to any person obtaining a copy
 *	of this software and associated documentation files (the "Software"), to deal
 *	in the Software without restriction, including without limitation the rights
 *	to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *	copies of the Software, and to permit persons to whom the Software is
 *	furnished to do so, subject to the following conditions:

 * 	The above copyright notice and this permission notice shall be included in all
 * 	copies or substantial portions of the Software.
 *
 * 	THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *	IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *	FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * 	AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *	LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *	OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * 	SOFTWARE.
 *
 */

import {type SchemaData} from '../schema/data';
import {type CustomTypesInit} from './types/init';
import {type CustomTypeVerifier} from './type/verifier';
import {Fate} from '@toreda/fate';
import {schemaError} from '../schema/error';
import {type CustomSchemaVerify} from './schema/verify';
import {type Resettable} from '@toreda/types';
import {type CustomSchemaType} from './schema/type';
import {Tracer} from '../tracer';
import {stringValue} from '@toreda/strong-types';
import {type SchemaId} from '../schema/id';
import {type SchemaFieldVerified} from '../schema/field/verified';
import {type LogLike} from '@toreda/shared-types';
import {builtinTypes} from '../builtin/types';

/**
 * Built-in type ids. Custom types can't use them because built-in types are always
 * matched first.
 */
const BUILTIN_TYPE_IDS: ReadonlySet<string> = new Set<string>(builtinTypes() as string[]);

/**
 * Custom type registration for a single schema instance.
 *
 * @remarks
 * A custom type id is registered with either a schema or a verifier function, never
 * both. Registered types are checked once, when they are registered.
 *
 * @category Schemas Custom Types
 */
export class CustomTypes<DataT, InputT extends SchemaData<DataT>> implements Resettable {
	public readonly log: LogLike;
	/** Registered custom type schemas. Add schemas with `registerSchema`. */
	public readonly schemas: ReadonlyMap<SchemaId, CustomSchemaType<DataT, InputT>>;
	/** Registered custom type verifiers. Add verifiers with `registerVerifier`. */
	public readonly verifiers: ReadonlyMap<string, CustomTypeVerifier<DataT>>;

	private readonly _schemas: Map<SchemaId, CustomSchemaType<DataT, InputT>>;
	private readonly _verifiers: Map<string, CustomTypeVerifier<DataT>>;
	/** Types registered by the constructor. `reset` restores them. */
	private readonly _initialSchemas: ReadonlyMap<SchemaId, CustomSchemaType<DataT, InputT>>;
	private readonly _initialVerifiers: ReadonlyMap<string, CustomTypeVerifier<DataT>>;

	constructor(init: CustomTypesInit<DataT, InputT>) {
		this._schemas = new Map<SchemaId, CustomSchemaType<DataT, InputT>>();
		this._verifiers = new Map<string, CustomTypeVerifier<DataT>>();
		this.schemas = this._schemas;
		this.verifiers = this._verifiers;
		this.log = init.base;

		this.registerSchemas(init?.schemas);
		this.registerVerifiers(init?.verifiers);

		this._initialSchemas = new Map(this._schemas);
		this._initialVerifiers = new Map(this._verifiers);
	}

	/**
	 * Register each schema in `items` as a custom type, using its key as the type id.
	 * Items which can't be registered are logged and skipped.
	 *
	 * @param items		Schemas keyed by custom type id.
	 */
	public registerSchemas(items?: Record<SchemaId, CustomSchemaType<DataT, InputT>> | null): void {
		if (!items) {
			return;
		}

		for (const key of Object.keys(items)) {
			this.registerSchema(key, items[key]);
		}
	}

	/**
	 * Register each verifier function in `items` as a custom type, using its key as the
	 * type id. Items which can't be registered are logged and skipped.
	 *
	 * @param items		Verifier functions keyed by custom type id.
	 */
	public registerVerifiers(items?: Record<string, CustomTypeVerifier<DataT>> | null): void {
		if (!items) {
			return;
		}

		for (const key of Object.keys(items)) {
			this.registerVerifier(key, items[key]);
		}
	}

	/**
	 * Check whether `id` is a registered custom type schema. Doesn't return true
	 * when `id` is registered with a verifier.
	 *
	 * @param id		Custom type id.
	 */
	public hasSchema(id: string): boolean {
		return this._schemas.has(id);
	}

	/**
	 * Check whether `id` is a registered custom type verifier. Doesn't return true
	 * when `id` is registered with a schema.
	 *
	 * @param id		Custom type id.
	 */
	public hasVerifier(id: string): boolean {
		return this._verifiers.has(id);
	}

	/**
	 * Register a verifier function as custom type `id`.
	 *
	 * @param id			Custom type id. Can't be empty, a built-in type id, end with a type
	 *						operator (`?` or `[]`), or already be registered.
	 * @param custom		Verifier function called with each value of type `id`.
	 * @returns				`true` when registered. `false` and a logged error otherwise.
	 */
	public registerVerifier(id: string, custom: CustomTypeVerifier<DataT>): boolean {
		const reason = this.isCustomVerifier(custom) ? this.idError(id) : 'not a function';
		if (reason) {
			this.log?.error(`Custom type verifier registration error for '${String(id)}': ${reason}.`);
			return false;
		}

		this._verifiers.set(id, custom);
		return true;
	}

	/**
	 * Register a schema as custom type `id`.
	 *
	 * @param id			Custom type id. Can't be empty, a built-in type id, end with a type
	 *						operator (`?` or `[]`), or already be registered.
	 * @param custom		Schema which verifies each value of type `id`.
	 * @returns				`true` when registered. `false` and a logged error otherwise.
	 */
	public registerSchema(id: string, custom: CustomSchemaType<DataT, InputT>): boolean {
		const reason = this.isSchema(custom) ? this.idError(id) : 'not a schema';
		if (reason) {
			this.log?.error(`Custom type registration error for '${String(id)}': ${reason}.`);
			return false;
		}

		this._schemas.set(id, custom);
		return true;
	}

	/**
	 * Get the verifier function registered as custom type `id`.
	 *
	 * @param id		Custom type id.
	 * @returns			Verifier, or `null` when `id` has no registered verifier.
	 */
	public getVerifier(id?: string): CustomTypeVerifier<DataT> | null {
		if (typeof id !== 'string') {
			return null;
		}

		return this._verifiers.get(id) ?? null;
	}

	/**
	 * Check whether `type` is a registered custom type of either kind.
	 *
	 * @param type		Custom type id.
	 */
	public has(type: string): boolean {
		return this._schemas.has(type) || this._verifiers.has(type);
	}

	/**
	 * Get the schema registered as custom type `id`.
	 *
	 * @param id		Custom type id.
	 * @returns			Schema, or `null` when `id` has no registered schema.
	 */
	public getSchema(id?: string): CustomSchemaType<DataT, InputT> | null {
		if (typeof id !== 'string') {
			return null;
		}

		return this._schemas.get(id) ?? null;
	}

	public isCustomVerifier(o: unknown): o is CustomTypeVerifier<DataT> {
		return typeof o === 'function';
	}

	public isSchema(o: unknown): o is CustomSchemaType<DataT, InputT> {
		if (!o || typeof o !== 'object') {
			return false;
		}

		return typeof (o as CustomSchemaType<DataT, InputT>).verify === 'function';
	}

	/**
	 * Verify `value` with the verifier function registered as custom type `type`.
	 *
	 * @remarks
	 * An error code set by the verifier is returned unchanged.
	 *
	 * @param type		Custom type id.
	 * @param value		Value to verify. May be a primitive.
	 * @param tracer	Path to the field being verified. Used in error codes.
	 * @param base		Logger for exceptions thrown by the verifier.
	 */
	public async verifyValue(
		type: string,
		value: unknown,
		tracer: Tracer,
		base: LogLike
	): Promise<Fate<SchemaFieldVerified<DataT>>> {
		const fate = new Fate<SchemaFieldVerified<DataT>>();

		const verifier = this.getVerifier(type);
		if (!verifier) {
			return fate.setErrorCode(schemaError(`missing_custom_type_verifier:${type}`, tracer.current()));
		}

		try {
			const result = await verifier(value);
			// Verifiers are caller code. Their result can't be trusted to be a Fate.
			if (typeof result?.ok !== 'function') {
				return fate.setErrorCode(
					schemaError(`custom_type_verifier_bad_result:${type}`, tracer.current())
				);
			}

			if (!result.ok()) {
				const code = result.errorCode();

				return fate.setErrorCode(
					code ? code : schemaError(`custom_type_verifier_failed:${type}`, tracer.current())
				);
			}

			fate.data = result.data;
			return fate.setSuccess(true);
		} catch (e: unknown) {
			const msg = e instanceof Error ? e.message : 'unknown_err_type';
			(base ?? this.log)?.error(`Exception in custom type verifier for '${type}': ${msg}.`);
			return fate.setErrorCode(schemaError('exception', tracer.current(), `verifier:${type}`));
		}
	}

	/**
	 * Verify `init.data` with the schema registered as custom type `init.valueType.typeId`.
	 *
	 * @param init		Parameters needed to perform verification.
	 */
	public async verify(init: CustomSchemaVerify<DataT>): Promise<Fate<SchemaFieldVerified<DataT>>> {
		const typeId = init?.valueType?.typeId;
		const schema = this.getSchema(typeId);

		if (!schema) {
			const fate = new Fate<SchemaFieldVerified<DataT>>();
			const tracer = init?.tracer ?? new Tracer();
			const name = stringValue(init?.schemaId, 'schema');

			return fate.setErrorCode(schemaError('missing_schema_typeId', tracer.child(name).current()));
		}

		try {
			return await schema.verify(init);
		} catch (e: unknown) {
			const fate = new Fate<SchemaFieldVerified<DataT>>();
			const tracer = init.tracer ?? new Tracer();
			const msg = e instanceof Error ? e.message : 'unknown_err_type';
			(init.base ?? this.log)?.error(`Exception in custom type schema for '${typeId}': ${msg}.`);

			return fate.setErrorCode(schemaError('exception', tracer.current(), `schema:${typeId}`));
		}
	}

	/**
	 * Reset registered types to the types registered by the constructor. Types
	 * registered later are removed.
	 */
	public reset(): void {
		this._schemas.clear();
		this._verifiers.clear();

		for (const [id, schema] of this._initialSchemas) {
			this._schemas.set(id, schema);
		}

		for (const [id, verifier] of this._initialVerifiers) {
			this._verifiers.set(id, verifier);
		}
	}

	/**
	 * Get the reason `id` can't be registered as a new custom type.
	 *
	 * @param id		Custom type id.
	 * @returns			Reason, or `null` when `id` can be registered.
	 */
	private idError(id: unknown): string | null {
		if (typeof id !== 'string') {
			return 'id is not a string';
		}

		if (id === '') {
			return 'id is empty';
		}

		if (BUILTIN_TYPE_IDS.has(id)) {
			return 'id is a built-in type';
		}

		// Field types are parsed before they are matched. The parser removes these
		// operators, so an id ending with one could never match a field type.
		if (id.endsWith('?') || id.endsWith('[]')) {
			return `id ends with a type operator ('?' or '[]')`;
		}

		if (this._schemas.has(id)) {
			return 'id is already registered with a schema';
		}

		if (this._verifiers.has(id)) {
			return 'id is already registered with a verifier';
		}

		return null;
	}
}
