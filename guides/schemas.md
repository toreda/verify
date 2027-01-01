# Schemas
A `Schema` verifies an object field by field and returns a new object with the verified fields. The output type is inferred from the fields.

```typescript
import {Schema, type Infer} from '@toreda/verify';

const userSchema = new Schema({
	name: 'User',
	fields: {
		id: 'string',
		age: 'uint?',
		email: 'string | null'
	}
});

type User = Infer<typeof userSchema>; // {id: string; email: string | null; age?: UInt}

const result = userSchema.verify({id: 'u1', email: null});
// {ok: true, data: {id: 'u1', email: null}, errorCode: ''}
```

## Fields
`fields` is an object keyed by field name. Each field is one of:

* A type spec: `'string'`.
* A union of type specs. The value must match at least one: `'string | null'`.
* A config object with options: `{types: 'string?', defaultValue: 'member', rules: [...], message: '...'}`.

Type specs are a [type name](types.md), a custom type name, or `self` for the schema itself (see [Recursive schemas](#recursive-schemas)), with optional operators:

| Spec | Matches | Output type |
| --- | --- | --- |
| `'string'` | a string | `string` |
| `'string?'` | a string, or an absent field | `string \| undefined`, optional |
| `'string[]'` | an array of strings. Empty arrays match. | `string[]` |
| `'string[]?'` | an array of strings, or an absent field | `string[] \| undefined`, optional |
| `'string \| null'` | a string or `null` | `string \| null` |
| `'string[] \| null[]'` | an array where each item is a string or `null` | `(string \| null)[]` |

* A union can also be written as a list, like `['string', 'null']`, and the two can be mixed. Spaces around `|` are optional. Each member is a type spec with its own operators, so `'string[] | null'` is an array of strings or `null`. In TypeScript, a misspelled member is a compile error that names it.
* Array values are checked one item at a time against the array types (`type[]`). A field with only non-array types doesn't accept arrays, and a field with only array types doesn't accept other values. A field can declare both, like `'string | string[]'`.
* Field types are checked when the schema is created. An unknown or misspelled type is a compile error in TypeScript, and the constructor throws in JavaScript.
* A config object's options are `types`, `defaultValue`, `rules`, `arrayRules`, `message`, `fields`, `schema`, `values`, `items`, `discriminator`, and `variants`. Any other key, like `optional`, `nullable`, or `default`, is a compile error that names the key, and the constructor throws with what to use instead, like `Schema 'User' field 'age' has unknown option 'optional'. Add '?' to the type, like 'string?'.`
* Types are tried in order, and the first one the value matches is used. So a field can't list a type together with a wider type that contains it, like `'string'` and `'phone'`, `'number'` and `'int'`, or `'string'` and a string enum: the wider type would accept every value without the narrower type's checks. The constructor throws for these in either order. `'array'` and `'iterable'` can't be listed with array item types like `'string[]'` either.

## Optional fields and defaults
A field is optional when one of its types ends with `?` or is `'undefined'`. Absent optional fields are left out of the output.

`defaultValue` is used in the output when the field is absent. It is verified like an input value. A default doesn't make a field optional by itself, so the field also needs a `?` type. A default on a required field would never be used, so it's a compile error, and the constructor throws:

```typescript
const schema = new Schema({
	name: 'Settings',
	fields: {
		theme: {types: 'string?', defaultValue: 'light'}
	}
});

schema.verify({}).data; // {theme: 'light'}
type Settings = Infer<typeof schema>; // {theme: string}
```

`InferInput<typeof schema>` is the type the schema accepts, where fields with a default are optional.

## Enums
Register lists of allowed values in `custom.enums`, then use their names as field types. A value must be one of the listed values, and the field's type is their union:

```typescript
const userSchema = new Schema({
	name: 'User',
	fields: {
		role: {types: 'role?', defaultValue: 'member'},
		permissions: 'permission[]'
	},
	custom: {
		enums: {
			role: ['admin', 'member', 'guest'],
			permission: ['read', 'write']
		}
	}
});

type User = Infer<typeof userSchema>;
// {role: 'admin' | 'member' | 'guest'; permissions: ('read' | 'write')[]}

userSchema.verify({role: 'owner', permissions: []}).errorCode;
// 'schemas:User.role|value_not_in_enum:role'
```

* Enums list strings, numbers, booleans, or bigints. Values are compared like `Set` items, with no coercion, so `'1'` doesn't match `1` and `'Admin'` doesn't match `'admin'`.
* Enum names work with every operator, like `'role?'`, `'role[]'`, and `'role | null'`. Use `'null'` and `?` for `null` and absent values. Enums can't list them.
* Default values and rules work like they do for other types.
* The constructor throws when an enum isn't a list, is empty, or lists another kind of value or `NaN`.

To check a value against a list in a ruleset, use `is.oneOf(list)`. Outside a schema or ruleset, use `isOneOf(value, list)`.

## Nested objects
Describe a nested object inline with `fields` on a field with an `object` type:

```typescript
const userSchema = new Schema({
	name: 'User',
	fields: {
		id: 'string',
		home: {
			types: 'object',
			fields: {
				street: 'string',
				zip: 'string',
				geo: {types: 'object?', fields: {lat: 'number', lng: 'number'}}
			}
		},
		previous: {types: 'object[]?', fields: {zip: 'string'}}
	}
});

type User = Infer<typeof userSchema>;
// {id: string; home: {street: string; zip: string; geo?: {lat: FiniteNumber; lng: FiniteNumber}}; previous?: {zip: string}[]}

userSchema.verify({id: 'u1', home: {street: 'Main', zip: 2139}}).errors;
// [{message: 'Expected a string, received an integer', path: ['home', 'zip'], ...}]
```

* The `object` type takes the usual operators: `'object?'` for an optional object, `'object[]'` for an array of objects, and `'object | null'` for an object or `null`.
* Nested fields are written like top-level ones, with types, defaults, rules, enums, and messages, and can nest again. Their types are inferred, and typos in them are compile errors.
* They can use the schema's custom types, and use its `strict` setting.
* Output has only the nested fields, in a new object.

To use a schema you already have, pass it as `schema` instead of `fields`, like `{types: 'object[]', schema: addressSchema}`. Its `transform` is used for its values.

## Records
For an object with any keys whose values all have one type, like a map from user IDs to scores, set `values` on a field with an `object` type:

```typescript
const gameSchema = new Schema({
	name: 'Game',
	fields: {
		scores: {types: 'object', values: 'uint'},
		labels: {types: 'object?', values: 'string | null'},
		players: {types: 'object', values: {types: 'object', fields: {name: 'string'}}}
	}
});

type Game = Infer<typeof gameSchema>;
// {scores: Record<string, UInt>; players: Record<string, {name: string}>; labels?: Record<string, string | null>}

gameSchema.verify({scores: {alice: 3, bob: -1}, players: {}}).errors;
// [{message: 'Expected a whole number, 0 or greater, received a negative integer', path: ['scores', 'bob'], ...}]
```

* `values` is a field spec, so values can have several types, an enum, rules, a `message`, nested `fields`, or `values` of their own. It can't have a default value.
* Each of the object's own keys is checked. The key is part of the path, like `['scores', 'bob']`.
* A value of `undefined` fails unless the value spec accepts it, like `'string?'`. Keys with accepted `undefined` values are left out of the output.
* Output is a new object, and a `__proto__` key stays an ordinary key.
* A field can have one of `fields`, `schema`, `values`, or `variants`.

## Tuples
For an array with a fixed type at each position, like a coordinate pair, set `items` on a field with an `array` type:

```typescript
const mapSchema = new Schema({
	name: 'Map',
	fields: {
		point: {types: 'array', items: ['number', 'number']},
		entry: {types: 'array?', items: ['string', 'int?']},
		route: {types: 'array[]', items: ['number', 'number']}
	}
});

type MapData = Infer<typeof mapSchema>;
// {point: [FiniteNumber, FiniteNumber]; route: [FiniteNumber, FiniteNumber][]; entry?: [string, Int?]}

mapSchema.verify({point: [1], route: [[0, 0], [1, 'x']]}).errors;
// [{message: 'Required', path: ['point', 1], ...},
//  {message: 'Expected a number, received a string', path: ['route', 1, 1], ...}]
```

* Each item is a field spec, so items can have several types, an enum, rules, a `message`, nested `fields`, `values`, or `items` of their own. Items can't have default values.
* Items whose types end with `?` are optional, and only the last items can be, like in TypeScript tuples. A missing required item fails with `Required`, and its index is in the path.
* Arrays with more items than the tuple fail with `tuple_item_count_<count>_exceeds_max_<max>`.
* Output is a new array the same length as the input.

## Object variants
For an object that can have one of several shapes, like a card or a bank payment, set `discriminator` to the key whose value picks the shape, and list each shape in `variants`, keyed by that value:

```typescript
const orderSchema = new Schema({
	name: 'Order',
	fields: {
		payment: {
			types: 'object',
			discriminator: 'kind',
			variants: {
				card: {fields: {number: 'string', cvc: 'string'}},
				bank: {fields: {iban: 'string'}},
				saved: {schema: savedPaymentSchema}
			}
		}
	}
});

type Payment = Infer<typeof orderSchema>['payment'];
// {kind: 'card'; number: string; cvc: string} | {kind: 'bank'; iban: string} | {kind: 'saved'; ...}

orderSchema.verify({payment: {kind: 'card', number: '4111111111111111'}}).errors;
// [{message: 'Required', path: ['payment', 'cvc'], ...}]
orderSchema.verify({payment: {kind: 'cash'}}).errors;
// [{message: "Expected one of 'card', 'bank', 'saved'", path: ['payment', 'kind'], ...}]
```

* The discriminator picks exactly one variant, so errors come only from that variant, and its fields never need to be told apart from another variant's.
* A missing discriminator fails with `Required`, and one that names no variant fails with `value_not_in_variants:<key>`. Both have the discriminator's key in the path.
* Each variant has `fields`, written like nested object fields, or a `schema`. Neither can include the discriminator: it's added to the output, before the variant's fields.
* Inline variants use the schema's custom types and `strict` setting. The discriminator isn't an unknown key in a strict variant.
* Operators work as usual, so `'object[]'` is an array of variant objects.

Without a discriminator, list named schemas as the field's types, like `types: ['card', 'bank']`. Types are tried in order and the first schema that passes is used, so use this only when the schemas can't both accept the same object.

## Named schemas
To use a schema by name, like other custom types, register it in `custom.schemas`:

```typescript
const addressSchema = new Schema({name: 'Address', fields: {zip: 'string', unit: 'int?'}});

const personSchema = new Schema({
	name: 'Person',
	fields: {
		home: 'address',
		previous: 'address[]?'
	},
	custom: {schemas: {address: addressSchema}}
});

const result = personSchema.verify({home: {zip: '10001'}, previous: [{zip: 5}]});
// result.errorCode: 'schemas:Person.previous.[0].zip|field_does_not_support_value_type:number'
// result.path: ['previous', 0, 'zip']
```

Nested values must be plain objects or class instances, not arrays or built-in objects like `Date`. Error codes and paths start from the root schema, like `schemas:Person.previous.[0].zip|...`.

## Recursive schemas
Type name `self` refers to the schema being defined, for data like trees, comment threads, and linked lists. It takes operators and unions like other type names, and its type is inferred:

```typescript
const nodeSchema = new Schema({
	name: 'Node',
	fields: {label: 'string', kids: 'self[]?'}
});

type Node = Infer<typeof nodeSchema>; // {label: string; kids?: Node[]}

nodeSchema.verify({label: 'a', kids: [{label: 'b', kids: [{label: 5}]}]}).errors;
// [{message: 'Expected a string, received an integer', path: ['kids', 0, 'kids', 0, 'label'], ...}]

const listSchema = new Schema({name: 'List', fields: {value: 'int', next: 'self | null'}});
```

* In inline objects and variants, `self` refers to the outermost schema being defined. A schema registered in `custom.schemas` has its own `self`.
* `self` values are verified with the schema's fields. Its `transform` applies to the output where the schema itself is used, not to each `self` value, so their type is the fields' type.
* An object that contains itself fails with `circular_reference`. The same object can appear in several places otherwise.
* Input nested more than 256 objects deep fails with `max_depth_exceeded`, so deep input can't exhaust the call stack. Change the limit with flag `maxDepth`.
* `self` can't be listed with `object` in one field, and no custom type can be named `self`. A schema can only refer to itself: for two schemas that refer to each other, like posts and comments, combine them into one schema with variants.

## Custom types
Most fields need more than a TypeScript primitive: a phone number is a string, but most strings aren't phone numbers. Define these in `custom.types` with the built-in type they narrow and the rules a value must pass:

```typescript
const value = new Ruleset<string>().value();

const contactSchema = new Schema({
	name: 'Contact',
	fields: {mobile: 'phone', backup: 'phone | null', port: 'port?'},
	custom: {
		types: {
			phone: {base: 'string', rules: [value.matches.pattern(/^\+?[0-9]{7,15}$/)]},
			port: {base: 'uint', rules: [new Ruleset<number>().value().is.lessThanOrEqualTo(65535)]}
		}
	}
});

type Contact = Infer<typeof contactSchema>;
// {mobile: Branded<string, 'phone'>; backup: Branded<string, 'phone'> | null; port?: Branded<UInt, 'port'>}

contactSchema.verify({mobile: 'call me', backup: null}).errors;
// [{message: 'Invalid phone', path: ['mobile'], errorCode: 'schemas:Contact.mobile|custom_type_rules_fail:phone:[...]'}]
```

* A value must match `base`, then pass `rules`, then pass `verify` when it's set. Values of another type fail with `Expected a valid phone, received an integer`, and values that fail the rules with `Invalid phone`.
* `verify` is a function that receives the value and returns a `Result`, like a [custom verifier](#custom-verifiers). Its data is the verified value, so it can normalize values, like formatting a phone number.
* Fields infer a custom type as a brand named after it, like `Branded<string, 'phone'>`. It works anywhere a `string` does, but a plain `string` isn't a `phone`, and neither is another custom type. Declare the type for your own code with `type Phone = Branded<string, 'phone'>`. Input types use the base type, like `string`.
* Like other custom types, names can't be built-in names, end with `?` or `[]`, or be registered twice.

### Building on other custom types
`base` can name another custom type, to narrow it further:

```typescript
types: {
	phone: {base: 'string', rules: [value.matches.pattern(/^\+?[0-9]{7,15}$/)]},
	mobile: {base: 'phone', rules: [value.matches.pattern(/^\+?1?7/)]}
}
```

* A `mobile` value is verified as a `phone` first: its base type, rules, and `verify`. Then `mobile`'s rules and `verify` check the `phone` output.
* Fields infer it as `Branded<Branded<string, 'phone'>, 'mobile'>`, so every `mobile` is also a `phone`, but a `phone` isn't a `mobile`.
* Messages use the field's type, like `Invalid mobile`, and error codes name the type whose rules failed, like `custom_type_rules_fail:phone:[...]`.
* A field can't list a custom type with a type it's built on, like `['phone', 'mobile']` or `['string', 'mobile']`.
* Bases can be registered in any order. The constructor throws for a base that isn't a built-in type or a custom type in `types`, and for a cycle of bases. In TypeScript, a misspelled base is a compile error.

## Custom verifiers
Register functions in `custom.verifiers` to verify any value. A verifier receives the value and returns a `Result` built with `resultOk` or `resultFail`. The data it returns is used in the output, and its type is inferred:

```typescript
import {isEmail, resultFail, resultOk, Schema} from '@toreda/verify';

const contactSchema = new Schema({
	name: 'Contact',
	fields: {email: 'normalizedEmail', backup: 'normalizedEmail?'},
	custom: {
		verifiers: {
			normalizedEmail: (value: unknown) =>
				isEmail(value) ? resultOk(value.toLowerCase()) : resultFail('bad_email')
		}
	}
});

contactSchema.verify({email: 'A@B.COM'}).data; // {email: 'a@b.com'}
```

Verifiers must be synchronous. A verifier that returns a promise fails with `custom_type_verifier_async:<name>`. One that throws fails with `exception`, and the exception is logged when the schema has a `log`.

Custom type names can't be built-in type names, can't end with `?` or `[]`, and can only be registered once. The constructor throws for invalid custom types.

## Rules
Use rules to check a field's content beyond its type. Write them with a ruleset value, like in [rulesets](rulesets.md):

```typescript
import {Ruleset, Schema} from '@toreda/verify';

const value = new Ruleset<string>().value();

const schema = new Schema({
	name: 'Post',
	fields: {
		title: {types: 'string', rules: [value.has.length.lessThan(100), value.is.not.empty()]},
		tags: {types: 'string[]', rules: [value.has.length.lessThanOrEqualTo(20)]}
	}
});
```

Array fields check rules for each item. Rules are skipped for `null` values the field's types accept. A field whose rules fail has error code `ruleset_fail:[<failed matchers>]`, like `schemas:Post.title|ruleset_fail:[Post.title.length has < 100]`, and a message describing the rules that failed, like `Length must be less than 100`. Neither includes the value.

### Array rules
`rules` on an array field check each item. To check the array itself, like how many items it has, use `arrayRules`, written with a ruleset value for the array:

```typescript
const tag = new Ruleset<string>().value();
const tags = new Ruleset<string[]>().value();

const schema = new Schema({
	name: 'Post',
	fields: {
		tags: {
			types: 'string[]',
			rules: [tag.has.length.lessThanOrEqualTo(20)],
			arrayRules: [tags.has.length.greaterThan(0), tags.has.length.lessThanOrEqualTo(5)]
		}
	}
});

schema.verify({tags: []}).errors;
// [{message: 'Length must be greater than 0', path: ['tags'], ...}]
schema.verify({tags: ['a', 'this tag is much too long']}).errors;
// [{message: 'Length must be at most 20', path: ['tags', 1], ...}]
```

* Array rules use the matchers for arrays: `has.length` and `contains`, like `tags.contains.oneOf(['news'])`. See [Collections](rulesets.md#collections).
* They're checked first, and an array that fails them isn't checked further: its error has the field's path, and there are no errors for its items. A maximum length then also limits the work done for input you don't trust.
* They apply to array values of a field with an array type, like `'string[]'` or `'string | int[]?'`. Values that aren't arrays, `null`, and absent fields skip them. A field without an array type can't have them: it's a compile error, and the constructor throws. For the `'array'` type, `rules` already check the whole array.
* They work in nested fields, record `values`, and tuple `items`, and a default value is checked with them.

## Checks across fields
Some rules need more than one field: two passwords that must match, or a start date before an end date. Write them as `checks`, functions that receive the verified fields and return `true` when they pass:

```typescript
const signup = new Schema({
	name: 'Signup',
	fields: {password: 'string', confirm: 'string', from: 'isodate?', to: 'isodate?'},
	checks: [
		{
			name: 'passwords_match',
			path: ['confirm'],
			message: 'Passwords must match',
			check: (data) => data.password === data.confirm
		},
		{
			name: 'dates_ordered',
			path: ['to'],
			message: 'Must not be before the start date',
			check: (data) => data.from === undefined || data.to === undefined || data.from <= data.to
		}
	]
});

signup.verify({password: 'a', confirm: 'b'}).errors;
// [{message: 'Passwords must match', path: ['confirm'], errorCode: 'schemas:Signup.confirm|check_failed:passwords_match'}]
```

* `name` names the check in its error code, `check_failed:<name>`. `path` is where the error is reported, so a form can show it at a field, and defaults to the object itself. `message` defaults to `Invalid <name>`.
* Checks run after every field passes, so `data` is typed by the fields and has default values. When a field fails, checks don't run, and the result has the field errors.
* Every check runs, and each that fails adds an error, up to `maxErrors`. They run before `transform`.
* A schema used as a nested schema or variant runs its own checks, with paths from the root, like `['billing', 'to']`. So do `self` values. Inline `fields` can't have checks: use a `schema` for those.
* Checks must be synchronous and return a boolean. One that returns a promise fails with `check_async:<name>`, and anything else that isn't a boolean with `check_bad_result:<name>`. One that throws fails with `exception`, and the exception is logged when the schema has a `log`.

## Unknown keys
Input keys without a matching field fail verification with `unknown_field`. With `strict: false`, they're ignored and left out of the output:

```typescript
const schema = new Schema({name: 'S', fields: {a: 'string'}});
schema.verify({a: 'x', b: 1}).errorCode; // 'schemas:S.b|unknown_field'

const loose = new Schema({name: 'S', strict: false, fields: {a: 'string'}});
loose.verify({a: 'x', b: 1}).data; // {a: 'x'}
```

Nested objects and inline variants use the root schema's `strict` setting. Schemas in `custom.schemas` and `schema` fields use their own.

## Transform
`transform` maps the verified fields to the output returned as `data`. Its return type becomes the schema's output type:

```typescript
const pointSchema = new Schema({
	name: 'Point',
	fields: {x: 'number', y: 'number'},
	transform: (data) => [data.x, data.y] as const
});

pointSchema.verify({x: 1, y: 2}).data; // [1, 2]
```

A transform that throws fails verification with `exception`. Nested schemas use their own transform for their values.

## Flags
`verify(data, flags)` takes optional flags:

| Flag | Effect |
| --- | --- |
| `minFieldCount` | Minimum number of schema fields present in the input. `0` turns it off. |
| `maxFieldCount` | Maximum number of keys in the input, including unknown keys. `0` turns it off. |
| `maxDepth` | Maximum number of objects nested in each other, counting the input. Defaults to `256`. `0` turns it off. Applies to nested schemas. |
| `failOnEmptyInputObject` | Fail for `{}`. Also applies to nested schemas. |
| `failOnEmptySchema` | Fail when the schema has no fields. Also applies to nested schemas. |
| `allErrors` | Overrides the schema's `allErrors` for this call. See [Results and errors](#results-and-errors). |
| `maxErrors` | Overrides the schema's `maxErrors` for this call: the most errors to collect. The schema's default is `1000`. `0` is no limit. |

## Results and errors
`verify` returns a frozen `Result`. When `ok` is `true`, `data` is a new object, with new objects and arrays for nested values, that isn't frozen, so you can change it. Values that aren't copied, like a `Date`, a `Time`, or data a custom verifier returns, are the ones you passed in or the verifier returned. When `ok` is `false`, `errors` lists everything that failed. `errors`, each error, and its `path` are frozen too. Each error has:

* `message`: what's wrong, in words, like `Expected a string, received an integer`. Show it to users.
* `errorCode`: a stable code for programs, like `schemas:User.id|field_does_not_support_value_type:number`.
* `path`: where, as field names and array indexes from the root, like `['tags', 1]`.

The result's own `errorCode` and `path` are the first error's.

```typescript
const result = userSchema.verify({id: 5, age: -1});
if (!result.ok) {
	result.errors.map((error) => [error.path, error.message]);
	// [
	// 	[['id'], 'Expected a string, received an integer'],
	// 	[['age'], 'Expected a whole number, 0 or greater, received a negative integer'],
	// 	[['email'], 'Required']
	// ]
	result.path; // ['id']
}
```

Every field, array item, item rule, and nested object is checked, so one call finds every error, up to the first 1,000 (see `maxErrors` below). Unknown keys come first when `strict` is `true`, then fields in schema order. Problems with the input as a whole stop verification at once with one error: input that is missing or isn't a plain object, a failed field count, and the empty input and empty schema flags.

Set `allErrors: false` in schema init to stop at the first error instead, so `errors` has one item. The `verify` flag `allErrors` overrides the schema's setting for one call. Nested schemas use the root schema's setting.

Verification stops after 1,000 errors, so input with many invalid values can't make the result, or the work to build it, grow without limit: an array with a million invalid items returns 1,000 errors, not a million. Set `maxErrors` in schema init to change the limit.

```typescript
const schema = new Schema({name: 'Import', maxErrors: 100, fields: {rows: 'string[]'}});

const result = schema.verify({rows: manyInvalidRows});
if (!result.ok) {
	result.errors.length; // 100
	result.truncated; // true: the input has more errors than these
}
```

* Verification stops once there are more errors than the limit, so later values aren't checked. `errors` has the first errors found, in the usual order.
* The limit counts every error in the result, including ones in nested objects. Nested schemas use the root schema's limit.
* Failed results have `truncated`. It's `true` when errors were left out, so the input has more errors than `errors` lists, and `false` when `errors` has all of them, including when the input has exactly `maxErrors` errors. Verification checks one error past the limit to tell the two apart.
* The default is `1000`. `0` is no limit: only use it for input you trust. The `verify` flag `maxErrors` overrides the schema's setting for one call.
* It has no effect when `allErrors` is `false`, which already stops at the first error.

### Messages
Messages describe what each field expected and what kind of value it received:

| Error | Message |
| --- | --- |
| A required field is absent | `Required` |
| The value doesn't match the field's types | `Expected a string or null, received an integer` |
| An enum value that isn't listed | `Expected one of 'admin', 'member'` |
| Rules failed | `Length must be less than 4`, `Must match the pattern /^[a-z]+$/` |
| A custom verifier failed | `Invalid email`, using the verifier's name |
| An unknown key, when `strict` is `true` | `Unknown field` |
| A custom verifier or `transform` threw, or returned something other than a `Result` | `Could not be verified` |
| An object that contains itself | `Circular reference` |
| Input nested too deeply | `Nested more than 256 objects deep` |

Messages never include the value itself, so they're safe to show and to log. Numbers are described by kind, like `a negative integer` or `a decimal number`, and other objects by their class, like `a Date`.

Set `message` on a field to use your own text for its errors, like for other languages or more specific wording. It replaces the messages of the field's errors and its array items' errors. Errors inside a nested schema keep their own messages. Error codes don't change.

```typescript
const value = new Ruleset<string>().value();

const signup = new Schema({
	name: 'Signup',
	fields: {
		email: {types: 'string', rules: [value.matches.pattern(/^[^@\s]+@[^@\s]+$/)], message: 'Enter a valid email address'},
		password: {types: 'string', rules: [value.has.length.greaterThanOrEqualTo(12)]}
	}
});

signup.verify({email: 'x', password: 'short'}).errors;
// [{message: 'Enter a valid email address', path: ['email'], ...},
//  {message: 'Length must be at least 12', path: ['password'], ...}]
```

Error codes have the form `schemas:<path>|<code>`, where the path starts with the root schema's name:

| Code | Meaning |
| --- | --- |
| `missing_schema_data` | The input is `null` or `undefined`. |
| `data_not_schema_data_object` | The input is not a plain object. |
| `missing_field_value` | A required field is absent. |
| `field_does_not_support_type:<type>` | No field type accepts this kind of value, like an array for a field without array types, or `null`. |
| `field_does_not_support_value_type:<type>` | The value doesn't match the field's types. |
| `value_does_not_contain_schema_data` | A nested object's or record's value is not a plain object. |
| `value_not_in_enum:<name>` | The value isn't one of the enum's listed values. |
| `value_not_in_variants:<key>` | An object's discriminator names none of its variants. |
| `custom_type_rules_fail:<name>:[...]` | The value has a custom type's base type but fails its rules. Lists the failed matchers, without the value. |
| `unknown_field` | An unknown key, when `strict` is `true`. |
| `ruleset_fail:[...]` | The field's rules failed. Lists the failed matchers, without the value. |
| `custom_type_verifier_failed:<name>` | A custom verifier failed without an error code. Verifiers that return a code use their own. |
| `custom_type_verifier_bad_result:<name>` | A custom verifier didn't return a `Result`. |
| `custom_type_verifier_async:<name>` | A custom verifier returned a promise. |
| `check_failed:<name>` | One of the schema's `checks` returned `false`. |
| `check_async:<name>`, `check_bad_result:<name>` | A check returned a promise, or something else that isn't a boolean. |
| `exception` | A custom verifier, check, or `transform` threw. |
| `tuple_item_count_<count>_exceeds_max_<max>` | A tuple has more items than it describes. |
| `circular_reference` | An object contains itself. |
| `max_depth_exceeded` | Objects are nested more than `maxDepth` deep. |
| `empty_input_object`, `empty_schema_object`, `field_count_...` | A flag check failed. |

## Creating a schema without throwing
`new Schema(init)` throws when the definition is invalid, like a field with an unsupported type or an unknown option. That suits definitions written in code, where the mistake is a bug and TypeScript reports most of them first. For definitions TypeScript can't check, like ones loaded from a file or a database, `Schema.create(init)` returns a `Result` instead:

```typescript
import {Schema, type SchemaInit} from '@toreda/verify';

const created = Schema.create(JSON.parse(text) as SchemaInit);
if (created.ok) {
	created.data.verify(input);
} else {
	created.errorCode; // 'schemas:User|invalid_schema'
	created.message; // "Schema 'User' field 'age' has unsupported type 'float'."
}
```

* It never throws, whatever it's given, including `null` and values that aren't objects.
* A failed result has error code `schemas:<name>|invalid_schema` and `message`, the message the constructor throws for the same definition. It reports the first problem found.
* A definition written in code is checked and inferred like the constructor's, so `Schema.create({name: 'User', fields: {id: 'string'}})` gives a typed schema.
* Data can hold type names, enums, and nested fields, but not functions or rules, so `custom.verifiers`, `rules`, and `transform` are added in code.

## Standard Schema
Schemas implement [Standard Schema](https://standardschema.dev), so libraries that accept one accept a `Schema`. Failed results have one issue for each error, with the error's readable message and path, so form libraries can show every field's error at once.

```typescript
userSchema['~standard'].validate({id: 5});
// {issues: [
// 	{message: 'Expected a string, received an integer', path: ['id']},
// 	{message: 'Required', path: ['email']}
// ]}
```

## JSON Schema
`toJsonSchema()` describes a schema as [JSON Schema](https://json-schema.org), for tools that take one: API docs, form builders, and model tool definitions. It returns a `Result`:

```typescript
const userSchema = new Schema({
	name: 'User',
	fields: {id: 'uuid', age: 'uint?', role: {types: 'role?', defaultValue: 'member'}, tags: 'string[]'},
	custom: {enums: {role: ['admin', 'member']}}
});

const result = userSchema.toJsonSchema();
if (result.ok) {
	result.data;
	// {
	// 	$schema: 'https://json-schema.org/draft/2020-12/schema',
	// 	title: 'User',
	// 	type: 'object',
	// 	properties: {
	// 		id: {type: 'string', format: 'uuid'},
	// 		age: {type: 'integer', minimum: 0},
	// 		role: {enum: ['admin', 'member'], default: 'member'},
	// 		tags: {type: 'array', items: {type: 'string'}}
	// 	},
	// 	required: ['id', 'tags'],
	// 	additionalProperties: false
	// }
}
```

| Flag | Effect |
| --- | --- |
| `io` | `'input'`, the default, describes what the schema accepts. `'output'` describes what it returns: fields with a default value are required, and unknown keys are never allowed. |
| `target` | `'draft-2020-12'`, the default, or `'draft-07'`. |
| `unsupported` | What to do with a part JSON Schema can't describe. `'fail'`, the default, fails. `'any'` writes `{}`, which accepts any value. |
| `rules` | What to do with a rule matcher JSON Schema can't describe, like `satisfy`. `'describe'`, the default, describes the rest of the rules and accepts any value in its place. `'strict'` fails with `json_schema_unsupported:rule:<matcher>`. |

* It describes types: objects, arrays, tuples, records, variants (as `oneOf`), enums, unions (as `anyOf`), optional fields, default values, and unknown keys. Other schemas go in `$defs`, and `self` is a `$ref`.
* It describes `rules`, `arrayRules`, and the rules of custom types: comparisons as `minimum` and `maximum`, `has.length` as `minLength` or `minItems`, `equalTo` and `oneOf` as `const` and `enum`, `divisibleBy` as `multipleOf`, `matches.pattern` as `pattern`, matchers like `email` as `format`, `contains` as `contains` and `minItems`, `haveProperty` as `required`, `not` as `not`, and `or` as `anyOf`. Enum values that fail the rules are left out, and so are types no value of which can pass them, like `int` for a `has.length` rule.
* It doesn't reject values `verify` accepts, apart from the length and format differences below, but can accept values `verify` rejects. Matchers it can't describe accept any value in their place: `satisfy`, `is.type`, `html5Tag`, `haveProperty` on values that aren't objects, and patterns with flags like `i`. So do matchers under `not` whose JSON Schema isn't exact: formats, `divisibleBy`, and patterns without the `u` flag. It doesn't describe `checks`, and in output, rules on objects, whose unknown keys output leaves out. Always verify input with the schema itself.
* JSON Schema counts a string's length in characters. `verify` counts UTF-16 units, like JavaScript, so a character outside the BMP, like an emoji, counts as 2. A string with emoji can fail a minimum length in JSON Schema and pass in `verify`.
* Formats are written as `format`: `email`, `uuid`, `uri`, `date`, `date-time`, `ipv4`, and `ipv6`. Many JSON Schema validators only check formats when told to, and each checks them its own way. Validators also check `multipleOf` by dividing, and some reject multiples from about 1e21.
* Parts without a JSON form fail with `schemas:<path>|json_schema_unsupported:<what>`: types `bigint`, `date`, `function`, `iterable`, `symbol`, and `time`, custom verifiers (`verifier:<name>`), and in output, a `transform`.

Schemas also implement [Standard JSON Schema](https://standardschema.dev/json-schema), so libraries that accept one can read it: `schema['~standard'].jsonSchema.input({target: 'draft-07'})`. As that spec requires, it throws where `toJsonSchema` fails.

## Logging
Pass any logger with an `error` method as `log` to log exceptions thrown by custom verifiers and `transform`. It's optional.

```typescript
const schema = new Schema({name: 'S', fields: {a: 'string'}, log: console});
```
