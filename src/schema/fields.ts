import {type Block} from '../block';
import {type Statement} from '../statement';
import {type TypeName, type TypeSpec} from '../type/name';
import {type CustomSchema} from './custom';

/**
 * Field type specs: one spec, or a list where the value must match at least one.
 *
 * @category Schemas
 */
export type SchemaFieldTypes<NameT extends string = TypeName> = TypeSpec<NameT> | readonly TypeSpec<NameT>[];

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
}

/**
 * Field definition: types alone, like `'string'` or `['string', 'null']`, or a config object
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
