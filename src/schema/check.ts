import {type TypeUnionCheck} from '../type/union';

/**
 * Compile-time checks for union type specs like `'string | null'`. Field types accept any
 * string containing `|`, because listing every union of every type would be too large for
 * TypeScript. These types check each member instead.
 */

type CheckTypes<T, NameT extends string> = T extends string
	? TypeUnionCheck<T, NameT>
	: T extends readonly unknown[]
		? {readonly [I in keyof T]: TypeUnionCheck<T[I], NameT>}
		: T;

type CheckConfig<T, NameT extends string> = {
	[K in keyof T]: K extends 'types'
		? CheckTypes<T[K], NameT>
		: K extends 'fields'
			? SchemaFieldsCheck<T[K], NameT>
			: K extends 'values'
				? CheckField<T[K], NameT>
				: K extends 'items'
					? {readonly [I in keyof T[K]]: CheckField<T[K][I], NameT>}
					: K extends 'variants'
						? {readonly [V in keyof T[K]]: CheckConfig<T[K][V], NameT>}
						: T[K];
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
