/**
 * Standard Schema interface, version 1. Copied from the spec at https://standardschema.dev so
 * no dependency is needed. Libraries and frameworks which accept Standard Schema, like tRPC,
 * TanStack Form, react-hook-form, and Hono, accept `Schema` and `Ruleset` objects.
 *
 * @category Standard Schema
 */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
	/** The Standard Schema properties. */
	readonly '~standard': StandardSchemaV1.Props<Input, Output>;
}

/**
 * @category Standard Schema
 */
export declare namespace StandardSchemaV1 {
	/** The Standard Schema properties interface. */
	export interface Props<Input = unknown, Output = Input> {
		/** The version number of the standard. */
		readonly version: 1;
		/** The vendor name of the schema library. */
		readonly vendor: string;
		/** Validates unknown input values. */
		readonly validate: (value: unknown) => Result<Output> | Promise<Result<Output>>;
		/** Inferred types associated with the schema. */
		readonly types?: Types<Input, Output> | undefined;
	}

	/** The result interface of the validate function. */
	export type Result<Output> = SuccessResult<Output> | FailureResult;

	/** The result interface if validation succeeds. */
	export interface SuccessResult<Output> {
		/** The typed output value. */
		readonly value: Output;
		/** The non-existent issues. */
		readonly issues?: undefined;
	}

	/** The result interface if validation fails. */
	export interface FailureResult {
		/** The issues of failed validation. */
		readonly issues: ReadonlyArray<Issue>;
	}

	/** The issue interface of the failure output. */
	export interface Issue {
		/** The error message of the issue. */
		readonly message: string;
		/** The path of the issue, if any. */
		readonly path?: ReadonlyArray<PropertyKey | PathSegment> | undefined;
	}

	/** The path segment interface of the issue. */
	export interface PathSegment {
		/** The key representing a path segment. */
		readonly key: PropertyKey;
	}

	/** The Standard Schema types interface. */
	export interface Types<Input = unknown, Output = Input> {
		/** The input type of the schema. */
		readonly input: Input;
		/** The output type of the schema. */
		readonly output: Output;
	}

	/** Infers the input type of a Standard Schema. */
	export type InferInput<Schema extends StandardSchemaV1> = NonNullable<
		Schema['~standard']['types']
	>['input'];

	/** Infers the output type of a Standard Schema. */
	export type InferOutput<Schema extends StandardSchemaV1> = NonNullable<
		Schema['~standard']['types']
	>['output'];
}

/**
 * The Standard JSON Schema interface, for values that can describe themselves as JSON Schema.
 * Written from the spec at https://standardschema.dev/json-schema.
 *
 * @category Standard Schema
 */
export interface StandardJSONSchemaV1<Input = unknown, Output = Input> {
	readonly '~standard': StandardJSONSchemaV1.Props<Input, Output>;
}

export declare namespace StandardJSONSchemaV1 {
	export interface Props<Input = unknown, Output = Input> {
		readonly version: 1;
		readonly vendor: string;
		readonly types?: StandardSchemaV1.Types<Input, Output> | undefined;
		readonly jsonSchema: Converter;
	}

	export interface Converter {
		/** JSON Schema for the input type. Throws when it can't be converted. */
		readonly input: (options: Options) => Record<string, unknown>;
		/** JSON Schema for the output type. Throws when it can't be converted. */
		readonly output: (options: Options) => Record<string, unknown>;
	}

	/** JSON Schema version to write. Any string is accepted, and unsupported ones throw. */
	export type Target = 'draft-2020-12' | 'draft-07' | 'openapi-3.0' | (string & {});

	export interface Options {
		readonly target: Target;
		readonly libraryOptions?: Record<string, unknown> | undefined;
	}
}

/**
 * Vendor name in the Standard Schema properties of `Schema` and `Ruleset`.
 *
 * @category Standard Schema
 */
export const standardVendor = '@toreda/verify';
