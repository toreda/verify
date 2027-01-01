import {
	type Branded,
	type Email,
	type IsoDate,
	type IsoDateTime,
	type Uuid,
	isEmail,
	type FiniteNumber,
	type Infer,
	type Int,
	type UInt,
	type Url,
	type InferInput,
	isOneOf,
	isPositiveInt,
	type PositiveInt,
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
		any.add(
			any.value().is.type('string | null'),
			any.value().must.match.type('int|string[]?'),
			any.value().must.havePropertyWithType('id', 'int | string')
		);
		// @ts-expect-error - every member of a union is checked.
		void (() => any.value().is.type('string | strnig'));
		// @ts-expect-error - members are checked in must.match.type too.
		void (() => any.value().must.match.type('flaot | null'));
		// @ts-expect-error - and in havePropertyWithType.
		void (() => any.value().must.havePropertyWithType('id', 'int | strnig'));

		const result = num.verify(7 as unknown);
		if (result.ok) {
			// Nothing checks that the value is a number, so data isn't typed as one.
			assertType<Equal<typeof result.data, unknown>>();
		}
		expect(result.ok).toBe(true);
	});

	it(`should type data by the ruleset's base`, () => {
		const int = new Ruleset('int');
		// Matchers and their arguments use the plain type, so literals work.
		int.add(int.value().is.greaterThan(0).and.is.not.equalTo(13));
		const intResult = int.verify(5);
		if (intResult.ok) {
			assertType<Equal<typeof intResult.data, Int>>();
		}

		const nullable = new Ruleset('string | null');
		const nullableResult = nullable.verify(null);
		if (nullableResult.ok) {
			assertType<Equal<typeof nullableResult.data, string | null>>();
		}

		const tags = new Ruleset('string[]');
		tags.add(tags.value().has.length.lessThan(3));
		const tagsResult = tags.verify(['a']);
		if (tagsResult.ok) {
			assertType<Equal<typeof tagsResult.data, string[]>>();
		}

		const positive = new Ruleset(isPositiveInt);
		positive.add(positive.value().is.lessThan(100).and.is.not.equalTo(13));
		const positiveResult = positive.verify(5);
		if (positiveResult.ok) {
			assertType<Equal<typeof positiveResult.data, PositiveInt>>();
		}

		type Point = {x: number; y: number};
		const point = new Ruleset((v: unknown): v is Point => typeof v === 'object' && v !== null);
		const pointResult = point.verify({x: 1, y: 2});
		if (pointResult.ok) {
			assertType<Equal<typeof pointResult.data, Point>>();
		}

		// @ts-expect-error - base type names are checked.
		void (() => new Ruleset('strnig'));
		// @ts-expect-error - so is every member of a union base.
		void (() => new Ruleset('string | strnig'));
		// @ts-expect-error - a base function must be a type guard. TypeScript infers guards from
		// functions like `(v: unknown) => typeof v === 'string'`, but not from this one.
		void (() => new Ruleset((v: unknown) => typeof v === 'string' && v.length > 2));
		// @ts-expect-error - string matchers aren't offered for an int base.
		void (() => int.value().has.length.lessThan(3));
		expect(intResult.ok && tagsResult.ok && positiveResult.ok && pointResult.ok).toBe(true);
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
				emails: 'mailbox[]'
			},
			custom: {
				schemas: {address},
				verifiers: {
					mailbox: (value: unknown) =>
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
					age?: UInt | undefined;
					home?: {street: string; zip: string | Int} | undefined;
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
				{mixed: (string | null)[]; either?: Int | string[] | undefined; opt?: string[] | undefined}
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

	it(`should infer inline nested objects`, () => {
		const address = new Schema({
			name: 'A',
			fields: {zip: 'string'},
			transform: (data) => ({postcode: data.zip})
		});
		const schema = new Schema({
			name: 'N',
			fields: {
				home: {
					types: 'object',
					fields: {
						street: 'string',
						unit: 'int?',
						geo: {types: ['object', 'null'], fields: {lat: 'number'}},
						kind: {types: 'kind?', defaultValue: 'house'}
					}
				},
				previous: {types: 'object[]?', fields: {zip: 'string'}},
				work: {types: 'object?', schema: address},
				loose: 'object'
			},
			custom: {enums: {kind: ['house', 'flat']}}
		});
		assertType<
			Equal<
				Infer<typeof schema>,
				{
					home: {
						street: string;
						geo: {lat: FiniteNumber} | null;
						kind: 'house' | 'flat';
						unit?: Int | undefined;
					};
					loose: Record<string, unknown>;
					previous?: {zip: string}[] | undefined;
					work?: {postcode: string} | undefined;
				}
			>
		>();
		assertType<Equal<InferInput<typeof schema>['home']['kind'], 'house' | 'flat' | undefined>>();
		assertType<Equal<NonNullable<InferInput<typeof schema>['work']>, {zip: string}>>();

		const option = (): unknown =>
			// @ts-expect-error - optional isn't a field option.
			new Schema({name: 'X', fields: {a: {types: 'string', optional: true}}});
		const nestedOption = (): unknown =>
			new Schema({
				name: 'X',
				// @ts-expect-error - options are checked in nested fields too.
				fields: {a: {types: 'object', fields: {b: {types: 'string', default: 'x'}}}}
			});
		const valueOption = (): unknown =>
			new Schema({
				name: 'X',
				// @ts-expect-error - and in record values.
				fields: {a: {types: 'object', values: {types: 'string', nullable: true}}}
			});
		const itemOption = (): unknown =>
			// @ts-expect-error - and in tuple items.
			new Schema({name: 'X', fields: {a: {types: 'array', items: [{types: 'string', min: 1}]}}});
		const variantOption = (): unknown =>
			new Schema({
				name: 'X',
				fields: {
					// @ts-expect-error - a variant has fields or a schema.
					a: {types: 'object', discriminator: 'k', variants: {b: {fields: {}, types: 'object'}}}
				}
			});
		const requiredDefault = (): unknown =>
			// @ts-expect-error - a default needs an optional type.
			new Schema({name: 'X', fields: {a: {types: 'string', defaultValue: 'x'}}});
		const requiredUnionDefault = (): unknown =>
			// @ts-expect-error - in unions and lists too.
			new Schema({name: 'X', fields: {a: {types: ['string | null', 'int'], defaultValue: 'x'}}});
		expect(requiredDefault).toThrow(`has a default value but isn't optional`);
		expect(requiredUnionDefault).toThrow(`has a default value but isn't optional`);
		new Schema({
			name: 'X',
			fields: {
				a: {types: 'string?', defaultValue: 'x'},
				b: {types: ['int', 'undefined'], defaultValue: 1},
				c: {types: 'int | string[]?', defaultValue: 1},
				d: {types: 'string', defaultValue: undefined}
			}
		});
		expect(option).toThrow(`unknown option 'optional'`);
		expect(nestedOption).toThrow(`unknown option 'default'`);
		expect(valueOption).toThrow(`unknown option 'nullable'`);
		expect(itemOption).toThrow(`unknown option 'min'`);
		expect(variantOption).toThrow(`variant 'b' has unknown option 'types'`);

		const typo = (): unknown =>
			// @ts-expect-error - typo in a nested field type.
			new Schema({name: 'X', fields: {a: {types: 'object', fields: {b: 'strnig'}}}});
		const unregistered = (): unknown =>
			// @ts-expect-error - nested fields can only use registered custom types.
			new Schema({name: 'X', fields: {a: {types: 'object', fields: {b: 'kind'}}}});
		expect(typo).toThrow();
		expect(unregistered).toThrow();

		expect(schema.verify({home: {street: 'x', geo: null}, loose: {}}).ok).toBe(true);
	});

	it(`should infer records`, () => {
		const schema = new Schema({
			name: 'R',
			fields: {
				scores: {types: 'object', values: 'int'},
				labels: {types: 'object?', values: ['string', 'null']},
				notes: {types: 'object', values: 'string?'},
				roles: {types: 'object', values: 'role'},
				players: {types: 'object[]', values: {types: 'object', fields: {name: 'string'}}}
			},
			custom: {enums: {role: ['admin', 'member']}}
		});
		assertType<
			Equal<
				Infer<typeof schema>,
				{
					scores: Record<string, Int>;
					notes: Record<string, string | undefined>;
					roles: Record<string, 'admin' | 'member'>;
					players: Record<string, {name: string}>[];
					labels?: Record<string, string | null> | undefined;
				}
			>
		>();

		const typo = (): unknown =>
			// @ts-expect-error - typo in a record value type.
			new Schema({name: 'X', fields: {a: {types: 'object', values: 'strnig'}}});
		expect(typo).toThrow();

		expect(schema.verify({scores: {a: 1}, notes: {}, roles: {}, players: []}).ok).toBe(true);
	});

	it(`should infer tuples`, () => {
		const schema = new Schema({
			name: 'T',
			fields: {
				point: {types: 'array', items: ['number', 'number']},
				range: {types: 'array?', items: ['int', ['int', 'null']]},
				entry: {types: 'array', items: ['string', 'int?']},
				path: {types: 'array[]', items: ['number', 'number']},
				pin: {types: 'array', items: [{types: 'object', fields: {label: 'string'}}, 'kind']},
				loose: 'array'
			},
			custom: {enums: {kind: ['home', 'work']}}
		});
		type Out = Infer<typeof schema>;
		assertType<Equal<Out['point'], [FiniteNumber, FiniteNumber]>>();
		assertType<Equal<Out['range'], [Int, Int | null] | undefined>>();
		assertType<Equal<Out['entry'], [string, (Int | undefined)?]>>();
		assertType<Equal<Out['path'], [FiniteNumber, FiniteNumber][]>>();
		assertType<Equal<Out['pin'], [{label: string}, 'home' | 'work']>>();
		assertType<Equal<Out['loose'], unknown[]>>();

		const typo = (): unknown =>
			// @ts-expect-error - typo in a tuple item type.
			new Schema({name: 'X', fields: {a: {types: 'array', items: ['int', 'strnig']}}});
		expect(typo).toThrow();

		expect(
			schema.verify({point: [1, 2], entry: ['a'], path: [], pin: [{label: 'x'}, 'home'], loose: []}).ok
		).toBe(true);
	});

	it(`should infer narrow built-in types as brands in output, and plain types in input`, () => {
		const schema = new Schema({
			name: 'B',
			fields: {n: 'number', i: 'int', u: 'uint?', link: 'url', ids: 'int[]', s: 'string'}
		});
		type Out = Infer<typeof schema>;
		type In = InferInput<typeof schema>;
		assertType<Equal<Out['n'], FiniteNumber>>();
		assertType<Equal<Out['i'], Int>>();
		assertType<Equal<Out['u'], UInt | undefined>>();
		assertType<Equal<Out['link'], Url>>();
		assertType<Equal<Out['ids'], Int[]>>();
		assertType<Equal<Out['s'], string>>();
		assertType<
			Equal<In, {n: number; i: number; link: string; ids: number[]; s: string; u?: number | undefined}>
		>();

		const result = schema.verify({n: 1, i: 2, link: 'https://a.b', ids: [], s: ''});
		if (result.ok) {
			const sum: number = result.data.i + result.data.n;
			// @ts-expect-error - a plain number isn't an Int.
			const notInt: Int = 5;
			// @ts-expect-error - a plain string isn't a Url.
			const notUrl: Url = 'https://a.b';
			void [sum, notInt, notUrl];
		}
		expect(result.ok).toBe(true);
	});

	it(`should infer custom types as brands named after the type`, () => {
		const value = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'C',
			fields: {mobile: 'phone', backup: ['phone', 'null'], ports: 'port[]?', zip: 'zip'},
			custom: {
				types: {
					phone: {base: 'string', rules: [value.matches.pattern(/^\+?[0-9]{7,15}$/)]},
					port: {base: 'uint'},
					zip: {base: 'string', verify: (v: unknown) => resultOk(String(v).toUpperCase())}
				}
			}
		});
		type Phone = Branded<string, 'phone'>;
		type Out = Infer<typeof schema>;
		assertType<Equal<Out['mobile'], Phone>>();
		assertType<Equal<Out['backup'], Phone | null>>();
		assertType<Equal<Out['ports'], Branded<UInt, 'port'>[] | undefined>>();
		assertType<Equal<Out['zip'], Branded<string, 'zip'>>>();
		assertType<Equal<InferInput<typeof schema>['mobile'], string>>();
		assertType<Equal<InferInput<typeof schema>['ports'], number[] | undefined>>();

		const result = schema.verify({mobile: '5551234567', backup: null, zip: 'ab1'});
		if (result.ok) {
			const text: string = result.data.mobile;
			// @ts-expect-error - a plain string isn't a phone.
			const phone: Phone = 'x';
			// @ts-expect-error - one brand isn't another.
			const zip: Branded<string, 'zip'> = result.data.mobile;
			void [text, phone, zip];
		}
		expect(result.ok).toBe(true);
	});

	it(`should infer object variants as a discriminated union`, () => {
		const saved = new Schema({name: 'S', fields: {token: 'string'}});
		const schema = new Schema({
			name: 'V',
			fields: {
				payment: {
					types: 'object',
					discriminator: 'kind',
					variants: {
						card: {fields: {number: 'string', cvc: 'string?'}},
						bank: {fields: {iban: 'string'}},
						saved: {schema: saved}
					}
				},
				refunds: {
					types: 'object[]?',
					discriminator: 'type',
					variants: {full: {fields: {}}, partial: {fields: {amount: 'uint'}}}
				}
			}
		});
		type Payment = Infer<typeof schema>['payment'];
		assertType<
			Equal<
				Payment,
				| {kind: 'card'; number: string; cvc?: string | undefined}
				| {kind: 'bank'; iban: string}
				| {kind: 'saved'; token: string}
			>
		>();
		assertType<
			Equal<
				Infer<typeof schema>['refunds'],
				({type: 'full'} | {type: 'partial'; amount: UInt})[] | undefined
			>
		>();

		const result = schema.verify({payment: {kind: 'bank', iban: 'x'}});
		if (result.ok && result.data.payment.kind === 'bank') {
			const iban: string = result.data.payment.iban;
			void iban;
		}

		const badFields = {
			a: {types: 'object', discriminator: 'k', variants: {b: {fields: {c: 'strnig'}}}}
		} as const;
		const typo = (): unknown =>
			// @ts-expect-error - typo in a variant field type.
			new Schema({name: 'X', fields: badFields});
		expect(typo).toThrow();
		expect(result.ok).toBe(true);
	});

	it(`should infer custom types built on other custom types as both brands`, () => {
		const value = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'Chain',
			fields: {mobile: 'mobile', phone: 'phone'},
			custom: {
				types: {
					phone: {base: 'string', rules: [value.matches.pattern(/^[0-9]+$/)]},
					mobile: {base: 'phone', rules: [value.matches.pattern(/^7/)]}
				}
			}
		});
		type Phone = Branded<string, 'phone'>;
		type Mobile = Branded<Phone, 'mobile'>;
		type Out = Infer<typeof schema>;
		assertType<Equal<Out['mobile'], Mobile>>();
		assertType<Equal<InferInput<typeof schema>['mobile'], string>>();

		const result = schema.verify({mobile: '7123', phone: '123'});
		if (result.ok) {
			const asPhone: Phone = result.data.mobile;
			// @ts-expect-error - a phone isn't a mobile.
			const asMobile: Mobile = result.data.phone;
			void [asPhone, asMobile];
		}
		expect(result.ok).toBe(true);

		const badBase = {types: {mobile: {base: 'phnoe'}}} as const;
		const typo = (): unknown =>
			// @ts-expect-error - a base must be a built-in type or another custom type.
			new Schema({name: 'X', fields: {a: 'mobile'}, custom: badBase});
		expect(typo).toThrow();
	});

	it(`should infer union type strings like lists`, () => {
		const schema = new Schema({
			name: 'U',
			fields: {
				a: 'string | null',
				b: 'int|string[]?',
				c: {types: 'role? | null', defaultValue: null},
				d: ['string | null', 'int'],
				e: {types: 'object', fields: {f: 'string | undefined'}},
				g: {types: 'array', items: ['number | null']},
				h: {types: 'object', values: 'phone | null'}
			},
			custom: {enums: {role: ['a', 'b']}, types: {phone: {base: 'string'}}}
		});
		assertType<
			Equal<
				Infer<typeof schema>,
				{
					a: string | null;
					c: 'a' | 'b' | null;
					d: string | null | Int;
					e: {f?: string | undefined};
					g: [FiniteNumber | null];
					h: Record<string, Branded<string, 'phone'> | null>;
					b?: Int | string[] | undefined;
				}
			>
		>();

		const typo = (): unknown =>
			// @ts-expect-error - every member of a union must be a type name.
			new Schema({name: 'X', fields: {a: 'strnig | null'}});
		const nested = {b: {types: 'object', fields: {c: 'int | flaot'}}} as const;
		const nestedTypo = (): unknown =>
			// @ts-expect-error - members are checked in nested fields too.
			new Schema({name: 'X', fields: nested});
		const unregistered = (): unknown =>
			// @ts-expect-error - members can only use registered custom types.
			new Schema({name: 'X', fields: {a: 'string | phone'}});
		expect(typo).toThrow();
		expect(nestedTypo).toThrow();
		expect(unregistered).toThrow();
		expect(schema.verify({a: null, c: 'a', d: 1, e: {}, g: [null], h: {}}).ok).toBe(true);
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

	it(`should infer format types as brands, with plain input types`, () => {
		const event = new Schema({
			name: 'Event',
			fields: {id: 'uuid', to: 'email[]', day: 'isodate', at: 'isodatetime?', created: 'date'}
		});
		assertType<
			Equal<Infer<typeof event>, {id: Uuid; to: Email[]; day: IsoDate; created: Date; at?: IsoDateTime}>
		>();
		assertType<
			Equal<
				InferInput<typeof event>,
				{id: string; to: string[]; day: string; created: Date; at?: string}
			>
		>();

		const email = new Ruleset('email');
		email.add(email.value().has.length.lessThan(100).and.is.not.equalTo('a@example.com'));
		const result = email.verify('b@example.com');
		if (result.ok) {
			assertType<Equal<typeof result.data, Email>>();
		}

		const input: unknown = 'a@example.com';
		if (isEmail(input)) {
			const plain: string = input;
			void plain;
		}

		// @ts-expect-error - format matchers need a string value.
		void (() => new Ruleset<number>().value().is.an.email());
		// @ts-expect-error - a plain string isn't an Email.
		void (() => ((value: Email) => value)('a@example.com'));
		expect(result.ok).toBe(true);
		expect(event.verify({}).ok).toBe(false);
	});

	it(`should infer recursive types for self`, () => {
		const node = new Schema({name: 'Node', fields: {label: 'string', kids: 'self[]?'}});
		type Node = {label: string; kids?: Node[]};
		assertType<Equal<Infer<typeof node>, Node>>();
		assertType<Equal<InferInput<typeof node>, Node>>();

		const list = new Schema({name: 'List', fields: {value: 'int', next: 'self | null'}});
		type List = {value: Int; next: List | null};
		assertType<Equal<Infer<typeof list>, List>>();

		const comment = new Schema({
			name: 'Comment',
			fields: {
				text: 'string',
				meta: {types: 'object?', fields: {parent: 'self?'}},
				body: {
					types: 'object',
					discriminator: 'kind',
					variants: {quote: {fields: {of: 'self'}}, plain: {fields: {}}}
				}
			}
		});
		type Comment = {
			text: string;
			meta?: {parent?: Comment};
			body: {kind: 'quote'; of: Comment} | {kind: 'plain'};
		};
		assertType<Equal<Infer<typeof comment>, Comment>>();

		// @ts-expect-error - self is checked like other type names.
		void (() => new Schema({name: 'X', fields: {a: 'slef'}}));
		expect(node.verify({label: 'a'}).ok && list.verify({value: 1, next: null}).ok).toBe(true);
		expect(comment.verify({text: 'a', body: {kind: 'plain'}}).ok).toBe(true);
	});

	it(`should be usable as a Standard Schema`, () => {
		function output<S extends StandardSchemaV1>(schema: S): StandardSchemaV1.InferOutput<S> | null {
			const result = schema['~standard'].validate(null);
			return result instanceof Promise || result.issues ? null : result.value;
		}

		const schema = new Schema({name: 'S', fields: {a: 'string'}});
		const out = output(schema);
		assertType<Equal<typeof out, {a: string} | null>>();
		const num = output(new Ruleset('number'));
		assertType<Equal<typeof num, FiniteNumber | null>>();
		const untyped = output(new Ruleset<number>());
		assertType<Equal<typeof untyped, unknown>>();
		function input<S extends StandardSchemaV1>(schema: S): StandardSchemaV1.InferInput<S> | null {
			return schema ? null : null;
		}
		const intInput = input(new Ruleset('int | null'));
		assertType<Equal<typeof intInput, number | null>>();

		expect(out).toBe(null);
		expect(num).toBe(null);
		expect(untyped).toBe(null);
		expect(intInput).toBe(null);
	});

	it(`should accept Schema<any, any, any>`, () => {
		const schema: Schema<any, any, any> = new Schema({name: 'S', fields: {a: 'string'}});

		expect(schema.verify({a: 'x'}).ok).toBe(true);
	});
});
