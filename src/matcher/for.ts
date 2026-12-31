/**
 * Replaces a matcher or block the ruleset's value type can't use. It has no call signature or
 * members, so using it is a type error which names the reason, e.g.
 * `Type 'MatcherUnavailable<"needs a number value">' has no call signatures`.
 *
 * @category Rulesets
 */
export interface MatcherUnavailable<ReasonT extends string> {
	readonly unavailable: ReasonT;
}

/**
 * `true` when `InputT` is `unknown` or `any`, or when part of `InputT` is a `CategoryT`.
 */
type Accepts<InputT, CategoryT> = unknown extends InputT
	? true
	: [Extract<InputT, CategoryT>] extends [never]
		? false
		: true;

/**
 * Collection types `contains` matchers check.
 *
 * @category Rulesets
 */
export type MatcherCollection = ReadonlyArray<unknown> | ReadonlySet<unknown> | ReadonlyMap<unknown, unknown>;

/** `MemberT` when `InputT` can be a number. */
export type ForNumber<InputT, MemberT> =
	Accepts<InputT, number> extends true ? MemberT : MatcherUnavailable<'needs a number value'>;

/** `MemberT` when `InputT` can be a string. */
export type ForString<InputT, MemberT> =
	Accepts<InputT, string> extends true ? MemberT : MatcherUnavailable<'needs a string value'>;

/** `MemberT` when `InputT` can have a `length`, like a string or array. */
export type ForLength<InputT, MemberT> =
	Accepts<InputT, string | {readonly length: number}> extends true
		? MemberT
		: MatcherUnavailable<'needs a value with a length, like a string or array'>;

/** `MemberT` when `InputT` can be an array, `Set`, or `Map`. */
export type ForCollection<InputT, MemberT> =
	Accepts<InputT, MatcherCollection> extends true
		? MemberT
		: MatcherUnavailable<'needs an array, Set, or Map value'>;

/** `MemberT` when `InputT` can be an object. */
export type ForObject<InputT, MemberT> =
	Accepts<InputT, object> extends true ? MemberT : MatcherUnavailable<'needs an object value'>;

/**
 * Value a matcher compares to: `InputT` itself, or `unknown` when `InputT` is `unknown`.
 */
export type MatcherValue<InputT> = unknown extends InputT ? unknown : InputT;

/**
 * Element of a collection value: array items, `Set` items, or `Map` values.
 */
export type MatcherElement<InputT> = unknown extends InputT
	? unknown
	: InputT extends ReadonlyArray<infer ItemT>
		? ItemT
		: InputT extends ReadonlySet<infer ItemT>
			? ItemT
			: InputT extends ReadonlyMap<unknown, infer ItemT>
				? ItemT
				: never;

/**
 * Use a matcher or block as the member type the ruleset's value type allows. Members are
 * created the same way for every value type. Only their declared type changes.
 * @internal
 */
export function matcherFor<MemberT>(member: unknown): MemberT {
	return member as MemberT;
}
