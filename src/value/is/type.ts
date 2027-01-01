import {typeCheck} from '../../type/check';
import {isTypeName, type TypeSpec} from '../../type/name';
import {typeSpecMembers} from '../../type/spec/members';
import {typeSpecParse} from '../../type/spec/parse';
import {type TypeUnionSpec} from '../../type/union';

/**
 * Determine if `spec` is a type spec `valueIsType` can check: a built-in type name with
 * optional `[]` and `?` operators, or a union of them like `'string | null'`. Every member of
 * a union must be supported.
 * @param spec		Value to check.
 *
 * @category Types
 */
export function valueTypeSupported(spec: unknown): spec is TypeSpec | TypeUnionSpec {
	const members = typeSpecMembers(spec);
	return members !== null && members.every((member) => isTypeName(typeSpecParse(member)?.name));
}

/**
 * Determine if `value` matches the type spec `spec`: a built-in type name with optional
 * operators, or a union of them like `'string | null'`, which matches when any member does.
 * `type[]` requires every array item to match `type`, and `type?` also matches `undefined`.
 * Returns `false` when any type name is unsupported.
 * `NaN` is excluded: `number` and `int` don't match `NaN`, `Infinity`, or `-Infinity`.
 * Use `is.NaN()` to check for `NaN` on purpose.
 * @param value		Value to check.
 * @param spec		Type spec, e.g. `string`, `int[]`, or `url?`.
 *
 * @category Types
 */
export function valueIsType(value: unknown, spec: TypeSpec | string): boolean {
	if (!valueTypeSupported(spec)) {
		return false;
	}

	return (typeSpecMembers(spec) ?? []).some((member) => memberIsType(value, member));
}

/**
 * Determine if `value` matches one type spec without `|`.
 */
function memberIsType(value: unknown, spec: string): boolean {
	const parsed = typeSpecParse(spec);
	if (!parsed || !isTypeName(parsed.name)) {
		return false;
	}

	if (parsed.optional && value === undefined) {
		return true;
	}

	if (!parsed.array) {
		return typeCheck(parsed.name, value);
	}

	if (!Array.isArray(value)) {
		return false;
	}

	// Not `every`, which skips empty slots in sparse arrays.
	for (const item of value) {
		if (!typeCheck(parsed.name, item)) {
			return false;
		}
	}

	return true;
}
