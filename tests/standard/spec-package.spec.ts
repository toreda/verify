import type * as Spec from '@standard-schema/spec';
import {
	Ruleset,
	Schema,
	type StandardJSONSchemaV1,
	type StandardSchemaV1,
	type StandardTypedV1
} from '../../src';

/**
 * The Standard Schema types in `src/standard/schema.ts` are a copy of `@standard-schema/spec`,
 * so the package has no dependency. These checks, run by `pnpm typecheck`, fail when the copy
 * and the package drift apart. At runtime the tests only use the objects through the package's
 * types.
 */
// Identical, not only assignable both ways: a function with one parameter is assignable to one
// with an extra optional parameter, and back, so that check misses a dropped `options`.
type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
function assertSame<T extends true>(): T | null {
	return null;
}

type In = {a: string; b?: number};
type Out = {a: string; b: number};

describe('Standard Schema types', () => {
	it(`should match @standard-schema/spec`, () => {
		assertSame<Same<StandardTypedV1<In, Out>, Spec.StandardTypedV1<In, Out>>>();
		assertSame<Same<StandardSchemaV1<In, Out>, Spec.StandardSchemaV1<In, Out>>>();
		assertSame<Same<StandardJSONSchemaV1<In, Out>, Spec.StandardJSONSchemaV1<In, Out>>>();
		assertSame<Same<StandardSchemaV1.Options, Spec.StandardSchemaV1.Options>>();
		assertSame<Same<StandardSchemaV1.Result<Out>, Spec.StandardSchemaV1.Result<Out>>>();
		assertSame<Same<StandardSchemaV1.Issue, Spec.StandardSchemaV1.Issue>>();
		assertSame<Same<StandardJSONSchemaV1.Options, Spec.StandardJSONSchemaV1.Options>>();
		assertSame<Same<StandardJSONSchemaV1.Target, Spec.StandardJSONSchemaV1.Target>>();
		assertSame<
			Same<
				StandardSchemaV1.InferOutput<Spec.StandardSchemaV1<In, Out>>,
				Spec.StandardSchemaV1.InferOutput<Spec.StandardSchemaV1<In, Out>>
			>
		>();

		expect(true).toBe(true);
	});

	it(`should let a Schema be used as the package's StandardSchemaV1 and StandardJSONSchemaV1`, () => {
		const schema = new Schema({name: 'S', fields: {a: 'string'}});
		const standard: Spec.StandardSchemaV1<unknown, {a: string}> = schema;
		const json: Spec.StandardJSONSchemaV1<unknown, {a: string}> = schema;

		expect(standard['~standard'].validate({a: 'x'}, {libraryOptions: {}})).toStrictEqual({
			value: {a: 'x'}
		});
		expect(json['~standard'].jsonSchema.input({target: 'draft-07'})).toMatchObject({type: 'object'});
	});

	it(`should let a Ruleset be used as the package's StandardSchemaV1`, () => {
		const ruleset = new Ruleset('int');
		const standard: Spec.StandardSchemaV1<unknown, number> = ruleset;

		expect(standard['~standard'].validate(3)).toStrictEqual({value: 3});
		expect(standard['~standard'].vendor).toBe('@toreda/verify');
	});
});
