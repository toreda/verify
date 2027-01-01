import {Ruleset as RulesetClass} from './ruleset/class';
import {type TypeSpec} from './type/name';
import {type TypeUnionCheck, type TypeUnionSpec} from './type/union';
import {type TypeSpecInput, type TypeSpecOutput} from './schema/infer';
import {type Unbranded} from './brand';

/**
 * Create a `Ruleset`. Give it a base to check the value's type before the rules, and the
 * result's `data` is typed by the base:
 *
 * * A built-in type spec, like `new Ruleset('string')` or `new Ruleset('int | null')`. Misspelled
 *   type names are compile errors, and the constructor throws for them in JavaScript.
 * * A type guard, like `new Ruleset(isPositiveInt)` or `new Ruleset((v): v is Foo => ...)`.
 *
 * Without a base, `new Ruleset<T>()` writes rules for `T` values, like schema field rules, but
 * nothing checks that a value is a `T`, so `data` is `unknown`.
 *
 * @category Rulesets
 */
export interface RulesetConstructor {
	new <const SpecT extends TypeSpec>(
		base: SpecT
	): RulesetClass<TypeSpecInput<SpecT>, TypeSpecOutput<SpecT>, TypeSpecInput<SpecT>>;
	new <const SpecT extends TypeUnionSpec>(
		base: SpecT & TypeUnionCheck<SpecT>
	): RulesetClass<TypeSpecInput<SpecT>, TypeSpecOutput<SpecT>, TypeSpecInput<SpecT>>;
	new <GuardT>(
		base: (value: unknown) => value is GuardT
	): RulesetClass<Unbranded<GuardT>, GuardT, Unbranded<GuardT>>;
	new <ValueT = unknown>(): RulesetClass<ValueT, unknown, unknown>;
	readonly prototype: RulesetClass;
}

/**
 * Reusable set of rules which verify a value, with an optional base that checks its type first.
 * Also a Standard Schema, so it can be used with libraries that accept one.
 *
 * `ValueT` is the type of value the rules describe. Matchers which can't check that type, like
 * `greaterThan` for a `string`, are type errors. `OutputT` is the type of `data` when every rule
 * passes: the base's type, or `unknown` without a base. `InputT` is the Standard Schema input
 * type.
 *
 * @category Rulesets
 *
 * @example
 * ```typescript
 * const ruleset = new Ruleset('int');
 * const value = ruleset.value();
 * ruleset.add(value.is.greaterThan(0).and.is.lessThan(100));
 *
 * const result = ruleset.verify(input);
 * if (result.ok) {
 * 	use(result.data); // Int
 * }
 * ```
 */
export type Ruleset<ValueT = unknown, OutputT = unknown, InputT = unknown> = RulesetClass<
	ValueT,
	OutputT,
	InputT
>;
export const Ruleset = RulesetClass as RulesetConstructor;
