import {
	type Infer,
	type InferInput,
	isOneOf,
	resultFail,
	type Result,
	resultOk,
	Ruleset,
	type SchemaError,
	Schema,
	type StandardSchemaV1
} from '../src';

/**
 * Compile-time checks, run by `pnpm typecheck` (`tsc -p tests`). Each `@ts-expect-error` line
 * must be a type error, and each `assertType` must hold. At runtime the tests only build the
 * same objects.
 */
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
function assertType<T extends true>(): T | void {}

describe('Types', () => {
	it(`should only offer matchers the ruleset's value type can use`, () => {
		const num = new Ruleset<number>();
		num.add(num.value().is.greaterThan(5).and.is.not.lessThan(1), num.value().must.be.between(0, 10));
		// @ts-expect-error - strings can't be compared with greaterThan.
		void (() => new Ruleset<string>().value().is.greaterThan(5));
		// @ts-expect-error - equalTo takes the ruleset's value type.
		void (() => num.value().is.equalTo('x'));
		// @ts-expect-error - contains needs an array, Set, or Map.
		void (() => num.value().contains.oneOf([1]));
		// @ts-expect-error - has.length needs a value with a length.
		void (() => num.value().has.length.lessThan(3));
		// @ts-expect-error - matchers check their arguments.
		void (() => num.value().is.greaterThan());

		const list = new Ruleset<string[]>();
		list.add(list.value().contains.oneOf(['a']), list.value().has.length.lessThan(3));
		// @ts-expect-error - list elements must be strings.
		void (() => list.value().contains.oneOf([1]));

		const any = new Ruleset();
		any.add(
			any.value().is.greaterThan(1),
			any.value().contains.oneOf([1]),
			any.value().has.length.equalTo(1)
		);
		// @ts-expect-error - type names are checked.
		void (() => any.value().is.type('strnig'));

		const result = num.verify(7 as unknown);
		if (result.ok) {
			assertType<Equal<typeof result.data, number>>();
		}
		expect(result.ok).toBe(true);
	});

	it(`should infer schema output and input types`, () => {
		const address = new Schema({name: 'Address', fields: {street: 'string', zip: ['string', 'int']}});
		const user = new Schema({
			name: 'User',
			fields: {
				id: 'string',
				age: 'uint?',
				email: ['string', 'null'],
				tags: 'string[]',
				role: {types: 'string?', defaultValue: 'member'},
				home: 'address?',
				emails: 'email[]'
			},
			custom: {
				schemas: {address},
				verifiers: {
					email: (value: unknown) =>
						typeof value === 'string' ? resultOk(value) : resultFail('bad_email')
				}
			}
		});

		type User = Infer<typeof user>;
		assertType<
			Equal<
				User,
				{
					id: string;
					email: string | null;
					tags: string[];
					role: string;
					emails: string[];
					age?: number | undefined;
					home?: {street: string; zip: string | number} | undefined;
				}
			>
		>();
		assertType<Equal<InferInput<typeof user>['role'], string | undefined>>();

		const result = user.verify({});
		if (result.ok) {
			assertType<Equal<typeof result.data, User>>();
		}
		expect(result.ok).toBe(false);
	});

	it(`should merge array types into one item type`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {mixed: ['string[]', 'null[]'], either: ['int', 'string[]?'], opt: 'string[]?'}
		});
		assertType<
			Equal<
				Infer<typeof schema>,
				{mixed: (string | null)[]; either?: number | string[] | undefined; opt?: string[] | undefined}
			>
		>();

		expect(schema.verify({mixed: ['a', null], either: 1}).ok).toBe(true);
	});

	it(`should infer enum fields as the union of their values`, () => {
		const schema = new Schema({
			name: 'E',
			fields: {
				role: 'role',
				backup: ['role', 'null'],
				roles: 'role[]?',
				level: {types: 'level?', defaultValue: 1}
			},
			custom: {enums: {role: ['admin', 'member'], level: [1, 2, 3]}}
		});
		assertType<
			Equal<
				Infer<typeof schema>,
				{
					role: 'admin' | 'member';
					backup: 'admin' | 'member' | null;
					level: 1 | 2 | 3;
					roles?: ('admin' | 'member')[] | undefined;
				}
			>
		>();
		assertType<Equal<InferInput<typeof schema>['level'], 1 | 2 | 3 | undefined>>();
		// @ts-expect-error - enum that isn't registered.
		expect(() => new Schema({name: 'X', fields: {a: 'size'}, custom: {enums: {role: ['a']}}})).toThrow();

		expect(schema.verify({role: 'admin', backup: null}).ok).toBe(true);
	});

	it(`should type is.oneOf lists and patterns, and narrow with isOneOf`, () => {
		const str = new Ruleset<string>();
		str.add(str.value().is.oneOf(['a', 'b']), str.value().must.be.oneOf(['c']));
		// @ts-expect-error - list items must be the ruleset's value type.
		void (() => str.value().is.oneOf([1]));
		// @ts-expect-error - oneOf takes a list.
		void (() => str.value().is.oneOf('a'));

		str.add(str.value().matches.pattern(/^a/), str.value().must.match.pattern(/b$/));
		// @ts-expect-error - pattern needs a string value.
		void (() => new Ruleset<number>().value().matches.pattern(/1/));
		// @ts-expect-error - pattern takes a RegExp.
		void (() => str.value().matches.pattern('a'));
		str.add(str.value().is.oneOf(['a']).and.matches.pattern(/a/).or.not.matches.pattern(/b/));
		// @ts-expect-error - pattern after and needs a string value too.
		void (() => new Ruleset<number>().value().is.greaterThan(1).and.matches.pattern(/1/));

		const isShort = (value: unknown): boolean => typeof value === 'string' && value.length < 5;
		str.add(
			str.value().must.satisfy(isShort),
			str.value().is.oneOf(['a']).and.must.not.satisfy(isShort, 'short')
		);
		// @ts-expect-error - predicates take unknown, because rules can verify any value.
		void (() => str.value().must.satisfy((value: string) => value.length < 5));
		// @ts-expect-error - predicates return a boolean.
		void (() => str.value().must.satisfy((value: unknown) => String(value)));
		// @ts-expect-error - the label is a string.
		void (() => str.value().must.satisfy(isShort, 5));

		const value: unknown = 'admin';
		if (isOneOf(value, ['admin', 'member'])) {
			assertType<Equal<typeof value, 'admin' | 'member'>>();
		}
		expect(isOneOf(value, ['admin', 'member'])).toBe(true);
	});

	it(`should type schema errors`, () => {
		const schema = new Schema({name: 'S', fields: {a: 'string'}});
		const result = schema.verify({});
		if (!result.ok) {
			assertType<Equal<typeof result.errors, readonly SchemaError[]>>();
			assertType<Equal<typeof result.path, readonly (string | number)[]>>();
		}
		const asResult: Result<{a: string}> = result;

		expect(asResult.ok).toBe(false);
	});

	it(`should reject unknown field types`, () => {
		// @ts-expect-error - typo in a type name.
		expect(() => new Schema({name: 'X', fields: {a: 'strnig'}})).toThrow();
		// @ts-expect-error - custom type that isn't registered.
		expect(() => new Schema({name: 'X', fields: {a: 'address'}})).toThrow();
	});

	it(`should infer the output of transform`, () => {
		const schema = new Schema({
			name: 'T',
			fields: {a: 'int'},
			transform: (data) => ({doubled: data.a * 2})
		});
		assertType<Equal<Infer<typeof schema>, {doubled: number}>>();

		expect(schema.verify({a: 2}).data).toStrictEqual({doubled: 4});
	});

	it(`should be usable as a Standard Schema`, () => {
		function output<S extends StandardSchemaV1>(schema: S): StandardSchemaV1.InferOutput<S> | null {
			const result = schema['~standard'].validate(null);
			return result instanceof Promise || result.issues ? null : result.value;
		}

		const schema = new Schema({name: 'S', fields: {a: 'string'}});
		const out = output(schema);
		assertType<Equal<typeof out, {a: string} | null>>();
		const num = output(new Ruleset<number>());
		assertType<Equal<typeof num, number | null>>();

		expect(out).toBe(null);
		expect(num).toBe(null);
	});

	it(`should accept Schema<any, any, any>`, () => {
		const schema: Schema<any, any, any> = new Schema({name: 'S', fields: {a: 'string'}});

		expect(schema.verify({a: 'x'}).ok).toBe(true);
	});
});
