import {type Branded, type Email, type IsoDate, type IsoDateTime, type Url, type Uuid} from '../brand';
import {type FiniteNumber, type Int, type UInt} from '../number/brand';
import {type ResultOk} from '../result';
import {type TypeSpecMembers} from '../type/union';
import {type StandardSchemaV1} from '../standard/schema';
import {type CustomTypeVerifier, type SchemaCustom} from './custom';
import {type SchemaFieldConfig, type SchemaFields} from './fields';

/**
 * A `Time` from `@toreda/time`, matched by type name `time`. A `Time` is a function that returns
 * its value, with `type` set to `'Time'` and methods. These are the members `time` checks for.
 *
 * @category Types
 */
export interface TimeLike {
	(): number;
	readonly type: 'Time';
	units(): string;
	set(value: number): TimeLike;
	add(value: number): TimeLike;
	sub(value: number): TimeLike;
	asMilliseconds(): number | null;
}

/**
 * TypeScript type of each built-in type name in verified output. Types narrower than a
 * TypeScript type are brands, like `Int` for `int`, so a plain `number` isn't an `Int`.
 *
 * @category Types
 */
export interface TypeNameTypes {
	array: unknown[];
	bigint: bigint;
	boolean: boolean;
	date: Date;
	email: Email;
	function: (...args: never[]) => unknown;
	int: Int;
	isodate: IsoDate;
	isodatetime: IsoDateTime;
	iterable: Iterable<unknown>;
	null: null;
	number: FiniteNumber;
	object: Record<string, unknown>;
	string: string;
	symbol: symbol;
	time: TimeLike;
	uint: UInt;
	undefined: undefined;
	url: Url;
	uuid: Uuid;
}

/**
 * TypeScript type of each built-in type name in input: the plain type, without brands.
 *
 * @category Types
 */
export type TypeNameInputTypes = {
	[NameT in keyof TypeNameTypes]: NameT extends 'int' | 'uint' | 'number'
		? number
		: NameT extends 'url' | 'email' | 'uuid' | 'isodate' | 'isodatetime'
			? string
			: TypeNameTypes[NameT];
};

type BuiltinType<NameT extends keyof TypeNameTypes, ModeT extends 'input' | 'output'> = ModeT extends 'output'
	? TypeNameTypes[NameT]
	: TypeNameInputTypes[NameT];

/**
 * TypeScript type of a custom type: its base type in input, and in output, the data its
 * `verify` returns or its base type, branded with its name.
 */
type CustomTypeType<
	TypeT,
	NameT,
	CustomT extends SchemaCustom,
	ModeT extends 'input' | 'output'
> = TypeT extends {
	base: infer BaseT;
}
	? ModeT extends 'input'
		? BaseType<BaseT, CustomT, 'input'>
		: Branded<
				TypeT extends {verify: infer VerifyT}
					? VerifierData<VerifyT>
					: BaseType<BaseT, CustomT, 'output'>,
				NameT & string
			>
	: never;

/**
 * TypeScript type of a custom type's base: a built-in type, or another custom type, whose brand
 * the type keeps, so every `mobile` is also a `phone`.
 */
type BaseType<
	BaseT,
	CustomT extends SchemaCustom,
	ModeT extends 'input' | 'output'
> = BaseT extends keyof TypeNameTypes
	? BuiltinType<BaseT, ModeT>
	: BaseT extends keyof NonNullable<CustomT['types']>
		? CustomTypeType<NonNullable<CustomT['types']>[BaseT], BaseT, CustomT, ModeT>
		: never;

type Simplify<T> = {[K in keyof T]: T[K]} & {};

type VerifierData<V> =
	V extends CustomTypeVerifier<infer DataT> ? Extract<ReturnType<V>, ResultOk<DataT>>['data'] : never;

type EnumValues<ListT> = ListT extends readonly (infer ValueT)[] ? ValueT : never;

type SchemaIo<S, ModeT extends 'input' | 'output'> = S extends StandardSchemaV1
	? NonNullable<S['~standard']['types']>[ModeT]
	: never;

declare const selfFields: unique symbol;

/**
 * Custom types with the fields of the schema being defined, which type name `self` refers to.
 * Type-only: nothing has this property at runtime.
 */
type WithSelf<FieldsT, CustomT extends SchemaCustom> = CustomT & {readonly [selfFields]: FieldsT};

/** TypeScript type of type name `self`: the type of the schema being defined. */
type SelfType<CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = CustomT extends {
	readonly [selfFields]: infer RootT;
}
	? [RootT] extends [never]
		? never
		: FieldsType<RootT, CustomT, ModeT>
	: never;

/**
 * Custom types where `self` is `never`. Whether a field is optional only depends on whether its
 * type accepts `undefined`, and `self` never does, so optional fields are found without the type
 * of the schema being defined, which depends on them.
 */
type WithoutSelf<CustomT extends SchemaCustom> = CustomT & {readonly [selfFields]: never};

/**
 * TypeScript type of a type name without operators. `ObjectT` and `ArrayT` are the types of
 * `object` and `array`, which a field's options can describe.
 */
type NameType<
	NameT,
	CustomT extends SchemaCustom,
	ModeT extends 'input' | 'output',
	ObjectT,
	ArrayT
> = NameT extends 'self'
	? SelfType<CustomT, ModeT>
	: NameT extends 'object'
		? ObjectT
		: NameT extends 'array'
			? ArrayT
			: NameT extends keyof TypeNameTypes
				? BuiltinType<NameT, ModeT>
				: NameT extends keyof NonNullable<CustomT['schemas']>
					? SchemaIo<NonNullable<CustomT['schemas']>[NameT], ModeT>
					: NameT extends keyof NonNullable<CustomT['verifiers']>
						? VerifierData<NonNullable<CustomT['verifiers']>[NameT]>
						: NameT extends keyof NonNullable<CustomT['enums']>
							? EnumValues<NonNullable<CustomT['enums']>[NameT]>
							: NameT extends keyof NonNullable<CustomT['types']>
								? CustomTypeType<NonNullable<CustomT['types']>[NameT], NameT, CustomT, ModeT>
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
type SpecsType<SpecT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output', ObjectT, ArrayT> =
	| NameType<WholeSpecName<SpecT>, CustomT, ModeT, ObjectT, ArrayT>
	| ([ArraySpecName<SpecT>] extends [never]
			? never
			: NameType<ArraySpecName<SpecT>, CustomT, ModeT, ObjectT, ArrayT>[])
	| (SpecT extends `${string}?` ? undefined : never);

/**
 * TypeScript type of verified values matching a built-in type spec, like `Int | null` for
 * `'int | null'`. Narrow types are brands.
 *
 * @category Types
 */
export type TypeSpecOutput<SpecT extends string> = SpecsType<
	TypeSpecMembers<SpecT>,
	Record<never, never>,
	'output',
	TypeNameTypes['object'],
	TypeNameTypes['array']
>;

/**
 * TypeScript type of values a built-in type spec accepts, without brands, like `number | null`
 * for `'int | null'`.
 *
 * @category Types
 */
export type TypeSpecInput<SpecT extends string> = SpecsType<
	TypeSpecMembers<SpecT>,
	Record<never, never>,
	'input',
	TypeNameTypes['object'],
	TypeNameTypes['array']
>;

/**
 * TypeScript type of a field's `object` type: the shape of its `fields` or `schema`, a record of
 * its `values`, a union of its `variants`, or any object when it has none of them.
 */
type ObjectType<FieldT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = FieldT extends {
	fields: infer NestedT;
}
	? FieldsType<NestedT, CustomT, ModeT>
	: FieldT extends {schema: infer SchemaT}
		? SchemaIo<SchemaT, ModeT>
		: FieldT extends {values: infer ValueT}
			? Record<string, FieldValue<ValueT, CustomT, ModeT>>
			: FieldT extends {discriminator: infer KeyT extends string; variants: infer VariantsT}
				? VariantsType<KeyT, VariantsT, CustomT, ModeT>
				: TypeNameTypes['object'];

/** Union of an object's variants, each with the discriminator set to the variant's name. */
type VariantsType<
	KeyT extends string,
	VariantsT,
	CustomT extends SchemaCustom,
	ModeT extends 'input' | 'output'
> = {
	[NameT in keyof VariantsT & string]: Simplify<
		{[K in KeyT]: NameT} & (VariantsT[NameT] extends {fields: infer NestedT}
			? FieldsType<NestedT, CustomT, ModeT>
			: VariantsT[NameT] extends {schema: infer SchemaT}
				? SchemaIo<SchemaT, ModeT>
				: never)
	>;
}[keyof VariantsT & string];

type IsAny<T> = 0 extends 1 & T ? true : false;

/** Specs of a field's types, with unions split into their members. */
type SpecsOf<TypesT> = TypesT extends string
	? TypeSpecMembers<TypesT>
	: TypesT extends readonly (infer SpecT)[]
		? TypeSpecMembers<SpecT>
		: never;

/** Type specs of a field definition. */
type FieldSpecs<FieldT> =
	FieldT extends SchemaFieldConfig<string> ? SpecsOf<FieldT['types']> : SpecsOf<FieldT>;

type FieldValue<FieldT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = SpecsType<
	FieldSpecs<FieldT>,
	CustomT,
	ModeT,
	ObjectType<FieldT, CustomT, ModeT>,
	ArrayType<FieldT, CustomT, ModeT>
>;

/** TypeScript type of a field's `array` type: a tuple of its `items`, or any array. */
type ArrayType<FieldT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = FieldT extends {
	items: infer ItemsT;
}
	? TupleType<ItemsT, CustomT, ModeT>
	: TypeNameTypes['array'];

/** Tuple of item specs. Items whose type accepts `undefined` are optional. */
type TupleType<
	ItemsT,
	CustomT extends SchemaCustom,
	ModeT extends 'input' | 'output'
> = ItemsT extends readonly [infer ItemT, ...infer RestT]
	? undefined extends FieldValue<ItemT, CustomT, ModeT>
		? [FieldValue<ItemT, CustomT, ModeT>?, ...TupleType<RestT, CustomT, ModeT>]
		: [FieldValue<ItemT, CustomT, ModeT>, ...TupleType<RestT, CustomT, ModeT>]
	: [];

type HasDefault<FieldT> = FieldT extends {defaultValue: infer DefaultT}
	? undefined extends DefaultT
		? false
		: true
	: false;

/** Fields which can be absent: their types accept `undefined`, and in output, they have no default. */
type OptionalKeys<FieldsT, CustomT extends SchemaCustom, ModeT extends 'input' | 'output'> = {
	[K in keyof FieldsT]: undefined extends FieldValue<FieldsT[K], WithoutSelf<CustomT>, ModeT>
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
> = FieldsType<FieldsT, WithSelf<FieldsT, CustomT>, 'output'>;

/**
 * Input type schema fields accept. Optional fields, including those with a default value, are
 * optional properties.
 *
 * @category Schemas
 */
export type SchemaFieldsInput<
	FieldsT extends SchemaFields<string>,
	CustomT extends SchemaCustom
> = FieldsType<FieldsT, WithSelf<FieldsT, CustomT>, 'input'>;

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
