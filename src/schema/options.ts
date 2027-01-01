/**
 * Options a schema field's config object can have. Other keys are compile errors, and the
 * schema constructor throws for them: an ignored key like `optional: true` would leave the field
 * with rules its author didn't mean.
 */
export const schemaFieldOptions = [
	'types',
	'defaultValue',
	'rules',
	'arrayRules',
	'message',
	'fields',
	'schema',
	'values',
	'items',
	'discriminator',
	'variants'
] as const;

/**
 * Key of a schema field's config object.
 *
 * @category Schemas
 */
export type SchemaFieldOption = (typeof schemaFieldOptions)[number];

/** Options one of a field's `variants` can have. */
export const schemaVariantOptions = ['fields', 'schema'] as const;

export type SchemaVariantOption = (typeof schemaVariantOptions)[number];

const useRules = `Use 'rules', like rules: [value.has.length.lessThan(50)].`;
const useArrayRules = `Use 'arrayRules', like arrayRules: [list.has.length.lessThan(10)].`;
const useOptional = `Add '?' to the type, like 'string?'.`;

/**
 * What to use in place of keys other validation libraries have, and misspelled options. Added to
 * the compile error and the constructor's error for the key.
 */
export const schemaFieldOptionHints = {
	type: `Use 'types'.`,
	optional: useOptional,
	required: useOptional,
	nullable: `Add null to the types, like 'string | null'.`,
	default: `Use 'defaultValue'.`,
	defaultvalue: `Use 'defaultValue'.`,
	enum: `Register the values in custom.enums, and use the enum's name as a type.`,
	min: useRules,
	max: useRules,
	minLength: useRules,
	maxLength: useRules,
	length: useRules,
	minItems: useArrayRules,
	maxItems: useArrayRules,
	nonempty: useArrayRules,
	itemRules: `Use 'rules'. They check each item of an array.`,
	listRules: `Use 'arrayRules'.`,
	pattern: useRules,
	rule: `Use 'rules'.`,
	validate: `Use 'rules', or register a function in custom.verifiers.`,
	field: `Use 'fields'.`,
	properties: `Use 'fields'.`,
	value: `Use 'values'.`,
	item: `Use 'items'.`,
	variant: `Use 'variants'.`,
	error: `Use 'message'.`
} as const;

type Hint<KeyT> = KeyT extends keyof typeof schemaFieldOptionHints
	? ` ${(typeof schemaFieldOptionHints)[KeyT]}`
	: '';

/**
 * Shown in the compile error for a key of a schema field's config object that isn't an option,
 * like `optional` or `default`.
 *
 * @category Schemas
 */
export interface UnknownFieldOption<KeyT extends string> {
	readonly error: `'${KeyT}' is not a field option.${Hint<KeyT>}`;
}

/**
 * Shown in the compile error for a `defaultValue` on a field that isn't optional. A default is
 * only used when the field is absent, and a required field can't be.
 *
 * @category Schemas
 */
export interface DefaultNeedsOptional {
	readonly error: `A field with a default value must be optional. Add '?' to its type, like 'string?'.`;
}

/**
 * Shown in the compile error for `arrayRules` on a field without an array type like
 * `'string[]'`. Other values, including `'array'` values, are checked by `rules`.
 *
 * @category Schemas
 */
export interface ArrayRulesNeedArrayType {
	readonly error: `A field with arrayRules must have an array type, like 'string[]'. Use 'rules' for other types.`;
}

/**
 * Shown in the compile error for a key of a variant that isn't `fields` or `schema`.
 *
 * @category Schemas
 */
export interface UnknownVariantOption<KeyT extends string> {
	readonly error: `'${KeyT}' is not a variant option. A variant has 'fields' or a 'schema'.`;
}

/**
 * First of the object's own keys that isn't one of `options`, or `null` when every key is.
 */
export function unknownOption(config: object, options: readonly string[]): string | null {
	return Object.keys(config).find((key) => !options.includes(key)) ?? null;
}

/**
 * What to use in place of an unknown field option, starting with a space, or `''` when the key
 * has no hint.
 */
export function schemaFieldOptionHint(key: string): string {
	return Object.hasOwn(schemaFieldOptionHints, key)
		? ` ${schemaFieldOptionHints[key as keyof typeof schemaFieldOptionHints]}`
		: '';
}
