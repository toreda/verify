/**
 * Type spec split into its name and operators.
 */
export interface TypeSpecParsed {
	/** Type name without operators. */
	name: string;
	/** `true` when the spec ends with `[]` (before any `?`). Value must be an array of `name` items. */
	array: boolean;
	/** `true` when the spec ends with `?`. `undefined` also matches. */
	optional: boolean;
}

/**
 * Split a type spec like `string[]?` into its name and operators. The optional operator `?`
 * must be the last character, after the array operator `[]` when both are used. Returns `null`
 * when `spec` is not a string or has no name.
 * @param spec		Type spec to parse.
 */
export function typeSpecParse(spec: unknown): TypeSpecParsed | null {
	if (typeof spec !== 'string') {
		return null;
	}

	let name = spec;
	const optional = name.endsWith('?');
	if (optional) {
		name = name.slice(0, -1);
	}

	const array = name.endsWith('[]');
	if (array) {
		name = name.slice(0, -2);
	}

	if (name.trim() === '' || name !== name.trim()) {
		return null;
	}

	return {name: name, array: array, optional: optional};
}
