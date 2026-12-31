import {type ResultOk} from '../result';
import {type StandardSchemaV1} from '../standard/schema';
import {type CustomTypeVerifier, type SchemaCustom} from './custom';
import {type SchemaFieldConfig, type SchemaFields} from './fields';

/**
 * `Time` objects from `@toreda/time`, matched by type name `time`.
 *
 * @category Types
 */
export interface TimeLike {
	readonly type: 'Time';
}

/**
 * TypeScript type of each built-in type name.
 *
 * @category Types
 */
export interface TypeNameTypes {
	array: unknown[];
	bigint: bigint;
	boolean: boolean;
	function: (...args: never[]) => unknown;
	int: number;
	iterable: Iterable<unknown>;
	null: null;
	number: number;
	object: Record<string, unknown>;
	string: string;
	symbol: symbol;
	time: TimeLike;
	uint: number;
	undefined: undefined;
	url: string;
}

type Simplify<T> = {[K in keyof T]: T[K]} & {};

type VerifierData<V> =
	V extends CustomTypeVerifier<infer DataT> ? Extract<ReturnType<V>, ResultOk<DataT>>['data'] : never;

type EnumValues<ListT> = ListT extends readonly (infer ValueT)[] ? ValueT : never;

type SchemaIo<S, ModeT extends 'input' | 'output'> = S extends StandardSchemaV1
	? NonNullable<S['~standard']['types']>[ModeT]
	: never;

/** TypeScript type of a type name without operators. `ObjectT` is the type of `object`. */
type NameType<
	NameT,
	CustomT extends SchemaCustom,
	ModeT extends 'input' | 'output',
	ObjectT
> = NameT extends 'object'
	? ObjectT
	: NameT extends keyof TypeNameTypes
		? TypeNameTypes[NameT]
		: NameT extends keyof NonNullable<CustomT['schemas']>
			? SchemaIo<NonNullable<CustomT['schemas']>[NameT], ModeT>
			: NameT extends keyof NonNullable<CustomT['verifiers']>
				? VerifierData<NonNullable<CustomT['verifiers']>[NameT]>
				: NameT extends keyof NonNullable<CustomT['enums']>
					? EnumValues<NonNullable<CustomT['enums']>[NameT]>
					: never;

/** Name in an array spec like `string[]` or `string[]?`. */
type ArraySpecName<SpecT> = SpecT extends `${infer NameT}[]?`
	? NameT
	: SpecT extends `${infer NameT}[]`
		? NameT
		: never;

/** Name in a non-array spec like `string` or `string?`. */
type WholeSpecName<SpecT> = SpecT extends `${string}[]` | `${string}[]?`
	? never
	: SpecT extends `${infer NameT}?`
		? NameT
		: SpecT;

/**
 * TypeScript type of a field's type specs. Non-array specs each add their type. Array items are
 * checked against every array spec, so array specs add one array of all their item types.
 * Specs ending with `?` add `undefined`.
 */
type SpecsType<SpecT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output', ObjectT> =
	| NameType<WholeSpecName<SpecT>, CustomT, ModeT, ObjectT>
	| ([ArraySpecName<SpecT>] extends [never]
			? never
			: NameType<ArraySpecName<SpecT>, CustomT, ModeT, ObjectT>[])
	| (SpecT extends `${string}?` ? undefined : never);

/**
 * TypeScript type of a field's `object` type: the shape of its `fields` or `schema`, or any
 * object when it has neither.
 */
type ObjectType<FieldT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = FieldT extends {
	fields: infer NestedT;
}
	? FieldsType<NestedT, CustomT, ModeT>
	: FieldT extends {schema: infer SchemaT}
		? SchemaIo<SchemaT, ModeT>
		: TypeNameTypes['object'];

type IsAny<T> = 0 extends 1 & T ? true : false;

type SpecsOf<TypesT> = TypesT extends string
	? TypesT
	: TypesT extends readonly (infer SpecT)[]
		? SpecT
		: never;

/** Type specs of a field definition. */
type FieldSpecs<FieldT> =
	FieldT extends SchemaFieldConfig<string> ? SpecsOf<FieldT['types']> : SpecsOf<FieldT>;

type FieldValue<FieldT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = SpecsType<
	FieldSpecs<FieldT>,
	CustomT,
	ModeT,
	ObjectType<FieldT, CustomT, ModeT>
>;

type HasDefault<FieldT> = FieldT extends {defaultValue: infer DefaultT}
	? undefined extends DefaultT
		? false
		: true
	: false;

/** Fields which can be absent: their types accept `undefined`, and in output, they have no default. */
type OptionalKeys<FieldsT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = {
	[K in keyof FieldsT]: undefined extends FieldValue<FieldsT[K], CustomT, ModeT>
		? ModeT extends 'output'
			? HasDefault<FieldsT[K]> extends true
				? never
				: K
			: K
		: never;
}[keyof FieldsT];

type FieldsType<FieldsT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> =
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	IsAny<FieldsT> extends true ? any : FieldsTypeOf<FieldsT, CustomT, ModeT>;

type FieldsTypeOf<FieldsT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = Simplify<
	{
		-readonly [K in Exclude<keyof FieldsT, OptionalKeys<FieldsT, CustomT, ModeT>>]: ModeT extends 'output'
			? HasDefault<FieldsT[K]> extends true
				? Exclude<FieldValue<FieldsT[K], CustomT, ModeT>, undefined>
				: FieldValue<FieldsT[K], CustomT, ModeT>
			: FieldValue<FieldsT[K], CustomT, ModeT>;
	} & {
		-readonly [K in OptionalKeys<FieldsT, CustomT, ModeT>]?: FieldValue<FieldsT[K], CustomT, ModeT>;
	}
>;

/**
 * Verified output type of schema fields. Optional fields without a default value are optional
 * properties. Fields with a default value are always present.
 *
 * @category Schemas
 */
export type SchemaFieldsOutput<
	FieldsT extends SchemaFields<string>,
	CustomT extends SchemaCustom
> = FieldsType<FieldsT, CustomT, 'output'>;

/**
 * Input type schema fields accept. Optional fields, including those with a default value, are
 * optional properties.
 *
 * @category Schemas
 */
export type SchemaFieldsInput<
	FieldsT extends SchemaFields<string>,
	CustomT extends SchemaCustom
> = FieldsType<FieldsT, CustomT, 'input'>;

/**
 * Verified output type of a schema or ruleset, the type of `data` when verification passes.
 *
 * @category Schemas
 * @example
 * ```typescript
 * const userSchema = new Schema({name: 'User', fields: {id: 'string', age: 'uint?'}});
 * type User = Infer<typeof userSchema>; // {id: string; age?: number}
 * ```
 */
export type Infer<SchemaT extends StandardSchemaV1> = StandardSchemaV1.InferOutput<SchemaT>;

/**
 * Input type a schema accepts. Same as `Infer`, except fields with a default value are optional.
 *
 * @category Schemas
 */
export type InferInput<SchemaT extends StandardSchemaV1> = StandardSchemaV1.InferInput<SchemaT>;
