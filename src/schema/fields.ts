import {type Block} from '../block';
import {type Statement} from '../statement';
import {type TypeName, type TypeSpec} from '../type/name';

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
