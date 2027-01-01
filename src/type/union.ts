import {type TypeName, type TypeSpec} from './name';

/**
 * Compile-time support for union type specs like `'string | null'`. Listing every union of
 * every type would be too large for TypeScript, so any string with `|` is accepted, and its
 * members are checked separately.
 */

/**
 * A type spec string with `|`, like `'string | null'`. Matches when any member does.
 *
 * @category Types
 */
export type TypeUnionSpec = `${string}|${string}`;

type Trim<S extends string> = S extends ` ${infer RestT}`
	? Trim<RestT>
	: S extends `${infer RestT} `
		? Trim<RestT>
		: S;

/**
 * Members of a union spec, trimmed: `'string | null'` gives `'string' | 'null'`.
 * @internal
 */
export type TypeSpecMembers<S> = S extends `${infer FirstT}|${infer RestT}`
	? Trim<FirstT> | TypeSpecMembers<RestT>
	: S extends string
		? Trim<S>
		: never;

/**
 * Shown in the compile error for a union with a member that isn't a type spec.
 *
 * @category Types
 */
export interface InvalidUnion<MemberT extends string> {
	readonly error: `'${MemberT}' is not a type name, or a type name with '[]' or '?'.`;
}

/**
 * `S` when every member of the union spec `S` is a type spec with a name in `NameT`, or `S` with
 * an `InvalidUnion` error naming the members that aren't. Specs without `|` are left as they are.
 * @internal
 */
export type TypeUnionCheck<S, NameT extends string = TypeName> = S extends TypeUnionSpec
	? [Exclude<TypeSpecMembers<S>, TypeSpec<NameT>>] extends [never]
		? S
		: S & InvalidUnion<Exclude<TypeSpecMembers<S>, TypeSpec<NameT>> & string>
	: S;
