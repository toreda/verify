# Schemas
A `Schema` verifies an object field by field and returns a new object with the verified fields. The output type is inferred from the fields.

```typescript
import {Schema, type Infer} from '@toreda/verify';

const userSchema = new Schema({
	name: 'User',
	fields: {
		id: 'string',
		age: 'uint?',
		email: ['string', 'null']
	}
});

type User = Infer<typeof userSchema>; // {id: string; email: string | null; age?: number}

const result = userSchema.verify({id: 'u1', email: null});
// {ok: true, data: {id: 'u1', email: null}, errorCode: ''}
```

## Fields
`fields` is an object keyed by field name. Each field is one of:

* A type spec: `'string'`.
* A list of type specs. The value must match at least one: `['string', 'null']`.
* A config object with options: `{types: 'string?', defaultValue: 'member', rules: [...], message: '...'}`.

Type specs are a [type name](types.md) or a custom type name, with optional operators:

| Spec | Matches | Output type |
| --- | --- | --- |
| `'string'` | a string | `string` |
| `'string?'` | a string, or an absent field | `string \| undefined`, optional |
| `'string[]'` | an array of strings. Empty arrays match. | `string[]` |
| `'string[]?'` | an array of strings, or an absent field | `string[] \| undefined`, optional |
| `['string', 'null']` | a string or `null` | `string \| null` |
| `['string[]', 'null[]']` | an array where each item is a string or `null` | `(string \| null)[]` |

* Array values are checked one item at a time against the array types (`type[]`). A field with only non-array types doesn't accept arrays, and a field with only array types doesn't accept other values. A field can declare both, like `['string', 'string[]']`.
* Field types are checked when the schema is created. An unknown or misspelled type is a compile error in TypeScript, and the constructor throws in JavaScript.

## Optional fields and defaults
A field is optional when one of its types ends with `?` or is `'undefined'`. Absent optional fields are left out of the output.

`defaultValue` is used in the output when the field is absent. It is verified like an input value. A default doesn't make a field optional by itself, so the field also needs a `?` type:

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
* Enum names work with every operator, like `'role?'`, `'role[]'`, and `['role', 'null']`. Use `'null'` and `?` for `null` and absent values. Enums can't list them.
* Default values and rules work like they do for other types.
* The constructor throws when an enum isn't a list, is empty, or lists another kind of value or `NaN`.

To check a value against a list in a ruleset, use `is.oneOf(list)`. Outside a schema or ruleset, use `isOneOf(value, list)`.

## Nested schemas
Register schemas as custom types in `custom.schemas`, then use their names as field types:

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

Nested values must be plain objects. Error codes and paths start from the root schema.

## Custom verifiers
Register functions in `custom.verifiers` to verify any value. A verifier receives the value and returns a `Result` built with `resultOk` or `resultFail`. The data it returns is used in the output, and its type is inferred:

```typescript
import {resultFail, resultOk, Schema} from '@toreda/verify';

const contactSchema = new Schema({
	name: 'Contact',
	fields: {email: 'email', backup: 'email?'},
	custom: {
		verifiers: {
			email: (value: unknown) =>
				typeof value === 'string' && value.includes('@')
					? resultOk(value.toLowerCase())
					: resultFail('bad_email')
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

## Unknown keys
Input keys without a matching field are ignored. With `strict: true`, they fail verification with `unknown_field`:

```typescript
const schema = new Schema({name: 'S', strict: true, fields: {a: 'string'}});

schema.verify({a: 'x', b: 1}).errorCode; // 'schemas:S.b|unknown_field'
```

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
| `failOnEmptyInputObject` | Fail for `{}`. Also applies to nested schemas. |
| `failOnEmptySchema` | Fail when the schema has no fields. Also applies to nested schemas. |
| `allErrors` | Overrides the schema's `allErrors` for this call. See [Results and errors](#results-and-errors). |

## Results and errors
`verify` returns a frozen `Result`. When `ok` is `false`, `errors` lists everything that failed. Each error has:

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

Every field, array item, item rule, and nested object is checked, so one call finds every error. Unknown keys come first when `strict` is `true`, then fields in schema order. Problems with the input as a whole stop verification at once with one error: input that is missing or isn't a plain object, a failed field count, and the empty input and empty schema flags.

Set `allErrors: false` in schema init to stop at the first error instead, so `errors` has one item. The `verify` flag `allErrors` overrides the schema's setting for one call. Nested schemas use the root schema's setting.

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
| `value_does_not_contain_schema_data` | A nested schema's value is not a plain object. |
| `value_not_in_enum:<name>` | The value isn't one of the enum's listed values. |
| `unknown_field` | An unknown key, when `strict` is `true`. |
| `ruleset_fail:[...]` | The field's rules failed. Lists the failed matchers, without the value. |
| `custom_type_verifier_failed:<name>` | A custom verifier failed without an error code. Verifiers that return a code use their own. |
| `custom_type_verifier_bad_result:<name>` | A custom verifier didn't return a `Result`. |
| `custom_type_verifier_async:<name>` | A custom verifier returned a promise. |
| `exception` | A custom verifier or `transform` threw. |
| `empty_input_object`, `empty_schema_object`, `field_count_...` | A flag check failed. |

## Standard Schema
Schemas implement [Standard Schema](https://standardschema.dev), so libraries that accept one accept a `Schema`. Failed results have one issue for each error, with the error's readable message and path, so form libraries can show every field's error at once.

```typescript
userSchema['~standard'].validate({id: 5});
// {issues: [
// 	{message: 'Expected a string, received an integer', path: ['id']},
// 	{message: 'Required', path: ['email']}
// ]}
```

## Logging
Pass any logger with an `error` method as `log` to log exceptions thrown by custom verifiers and `transform`. It's optional.

```typescript
const schema = new Schema({name: 'S', fields: {a: 'string'}, log: console});
```
