import {type Block} from '../block';
import {type Statement} from '../statement';
import {type TypeName, type TypeSpec} from '../type/name';
import {type TypeUnionSpec} from '../type/union';
import {type CustomSchema} from './custom';

/**
 * Field type specs: one spec, a union like `'string | null'`, or a list like
 * `['string', 'null']`. The value must match at least one type. Unions and lists can be mixed.
 *
 * @category Schemas
 */
export type SchemaFieldTypes<NameT extends string = TypeName> =
	TypeSpec<NameT> | TypeUnionSpec | readonly (TypeSpec<NameT> | TypeUnionSpec)[];

/**
 * Field definition with options.
 *
 * @category Schemas
 */
export interface SchemaFieldConfig<NameT extends string = TypeName> {
	/** Types the field value can have. It must match at least one. */
	types: SchemaFieldTypes<NameT>;
	/**
	 * Used in output when the field is absent from input. Verified like an input value. Doesn't
	 * make the field optional by itself: its types also need `undefined` or a `?` type.
	 */
	defaultValue?: unknown;
	/**
	 * Rules the field value must pass, written with a ruleset value:
	 * `rules: [value.has.length.lessThan(50)]`. Array fields check each item. Not applied to
	 * `null` values the field's types accept.
	 */
	rules?: readonly Block<Statement<unknown>>[];
	/**
	 * Rules an array must pass as a whole, for a field with an array type like `'string[]'`,
	 * written with a ruleset value for the array: `arrayRules: [list.has.length.lessThan(10)]`.
	 * `rules` check each item, and these check the array, like how many items it has. They're
	 * checked first, and an array that fails them isn't checked further, so a limit on its length
	 * also limits the work done for it.
	 */
	arrayRules?: readonly Block<Statement<unknown>>[];
	/**
	 * Message for every error of this field and its array items, in place of the default
	 * messages, like `'Enter an email address'`. Errors inside nested schemas keep their own.
	 */
	message?: string;
	/**
	 * Fields of the nested object, for a field with an `object` type, like
	 * `{types: 'object?', fields: {street: 'string', zip: 'string'}}`. Verified and inferred like
	 * a nested schema, with the same custom types and `strict` setting as this schema.
	 */
	fields?: SchemaFields<NameT>;
	/**
	 * Schema that verifies the nested object, for a field with an `object` type, like
	 * `{types: 'object[]', schema: addressSchema}`. Any `Schema` works, without registering it.
	 */
	schema?: CustomSchema;
	/**
	 * Spec every value must match, for a field with an `object` type used as a record: an object
	 * with any keys, like `{types: 'object', values: 'int'}` for `Record<string, number>`. Values
	 * are verified like fields, so this can be any field spec except one with a default value.
	 */
	values?: SchemaFieldSpec<NameT>;
	/**
	 * Spec of each item, for a field with an `array` type used as a tuple, like
	 * `{types: 'array', items: ['string', 'int?']}` for `[string, number?]`. Items are verified like
	 * fields. Items with a `?` type are optional, and only the last items can be. Arrays with more
	 * items fail.
	 */
	items?: readonly SchemaFieldSpec<NameT>[];
	/**
	 * Key whose value picks one of the `variants`, for a field with an `object` type whose value
	 * can have several shapes, like `'kind'`. Its value must be one of the variants' names.
	 */
	discriminator?: string;
	/**
	 * Shapes the object can have, keyed by the `discriminator` value that picks each one, like
	 * `{card: {fields: {number: 'string'}}, bank: {fields: {iban: 'string'}}}`. Output has the
	 * discriminator and the variant's fields.
	 */
	variants?: {readonly [name: string]: SchemaVariant<NameT>};
}

/**
 * One shape of an object with `variants`: its `fields`, or a `schema` that verifies it. Neither
 * includes the discriminator.
 *
 * @category Schemas
 */
export interface SchemaVariant<NameT extends string = TypeName> {
	fields?: SchemaFields<NameT>;
	schema?: CustomSchema;
}

/**
 * Field definition: types alone, like `'string'` or `'string | null'`, or a config object
 * with options.
 *
 * @category Schemas
 */
export type SchemaFieldSpec<NameT extends string = TypeName> =
	SchemaFieldTypes<NameT> | SchemaFieldConfig<NameT>;

/**
 * Schema fields, keyed by field name.
 *
 * @category Schemas
 */
export type SchemaFields<NameT extends string = TypeName> = {readonly [name: string]: SchemaFieldSpec<NameT>};
