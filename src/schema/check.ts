import {type TypeSpecMembers, type TypeUnionCheck} from '../type/union';
import {
	type ArrayRulesNeedArrayType,
	type DefaultNeedsOptional,
	type SchemaFieldOption,
	type SchemaVariantOption,
	type UnknownFieldOption,
	type UnknownVariantOption
} from './options';

/**
 * Compile-time checks for schema fields: union type specs like `'string | null'`, and the keys
 * of config objects. Field types accept any string containing `|`, because listing every union
 * of every type would be too large for TypeScript. These types check each member instead.
 */

type CheckTypes<T, NameT extends string> = T extends string
	? TypeUnionCheck<T, NameT>
	: T extends readonly unknown[]
		? {readonly [I in keyof T]: TypeUnionCheck<T[I], NameT>}
		: T;

/**
 * Checks a field's config object. Keys that aren't field options, like `optional`, get an
 * `UnknownFieldOption` error instead of being ignored.
 */
type CheckConfig<T, NameT extends string> = {
	[K in keyof T]: K extends 'types'
		? CheckTypes<T[K], NameT>
		: K extends 'fields'
			? SchemaFieldsCheck<T[K], NameT>
			: K extends 'values'
				? CheckField<T[K], NameT>
				: K extends 'items'
					? CheckItems<T[K], NameT>
					: K extends 'variants'
						? CheckVariants<T[K], NameT>
						: K extends 'defaultValue'
							? CheckDefault<T, T[K]>
							: K extends 'arrayRules'
								? CheckArrayRules<T, T[K]>
								: K extends SchemaFieldOption
									? T[K]
									: UnknownFieldOption<K & string>;
};

/**
 * `RulesT` when the config's types include an array type like `'string[]'`, or an
 * `ArrayRulesNeedArrayType` error when they don't. Types that aren't literals are left to the
 * constructor.
 */
type CheckArrayRules<ConfigT, RulesT> = ConfigT extends {readonly types: infer TypesT}
	? string extends TypesMembers<TypesT>
		? RulesT
		: [Extract<TypesMembers<TypesT>, `${string}[]` | `${string}[]?`>] extends [never]
			? ArrayRulesNeedArrayType
			: RulesT
	: RulesT;

/** Members of a field's types, whether written as one spec, a union, or a list. */
type TypesMembers<T> = T extends readonly unknown[] ? TypeSpecMembers<T[number]> : TypeSpecMembers<T>;

/**
 * `DefaultT` when the config's types make the field optional, with a `?` type or `undefined`, or
 * a `DefaultNeedsOptional` error when they don't. Types that aren't literals can't be checked, so
 * they're left to the constructor.
 */
type CheckDefault<ConfigT, DefaultT> = [DefaultT] extends [undefined]
	? DefaultT
	: ConfigT extends {readonly types: infer TypesT}
		? string extends TypesMembers<TypesT>
			? DefaultT
			: [Extract<TypesMembers<TypesT>, `${string}?` | 'undefined'>] extends [never]
				? DefaultNeedsOptional
				: DefaultT
		: DefaultT;

/**
 * Checks each item spec of a tuple. Mapping over a type parameter keeps `T` a tuple, so only its
 * items are checked, not array members like `length`.
 */
type CheckItems<T, NameT extends string> = {readonly [I in keyof T]: CheckField<T[I], NameT>};

type CheckVariants<T, NameT extends string> = {readonly [V in keyof T]: CheckVariant<T[V], NameT>};

type CheckVariant<T, NameT extends string> = {
	[K in keyof T]: K extends 'fields'
		? SchemaFieldsCheck<T[K], NameT>
		: K extends SchemaVariantOption
			? T[K]
			: UnknownVariantOption<K & string>;
};

type CheckField<T, NameT extends string> = T extends string | readonly unknown[]
	? CheckTypes<T, NameT>
	: T extends object
		? CheckConfig<T, NameT>
		: T;

/**
 * Checks every union type spec in `FieldsT`, including in nested fields, record values, tuple
 * items, and variants, so `'strnig | null'` is a compile error that names `'strnig'`.
 * @internal
 */
export type SchemaFieldsCheck<FieldsT, NameT extends string> = {
	[K in keyof FieldsT]: CheckField<FieldsT[K], NameT>;
};
