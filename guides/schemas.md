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
* A config object with options: `{types: 'string?', defaultValue: 'member', rules: [...]}`.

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

Array fields check rules for each item. Rules are skipped for `null` values the field's types accept. A field whose rules fail has error code `ruleset_fail:[<failed matchers>]`.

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

## Results and errors
`verify` returns a frozen `Result`. When `ok` is `false`, `errorCode` says why, and `path` says where, as field names and array indexes from the root.

Error codes have the form `schemas:<path>|<code>`, where the path starts with the root schema's name:

| Code | Meaning |
| --- | --- |
| `missing_schema_data` | The input is `null` or `undefined`. |
| `data_not_schema_data_object` | The input is not a plain object. |
| `missing_field_value` | A required field is absent. |
| `field_does_not_support_type:<type>` | No field type accepts this kind of value, like an array for a field without array types, or `null`. |
| `field_does_not_support_value_type:<type>` | The value doesn't match the field's types. |
| `value_does_not_contain_schema_data` | A nested schema's value is not a plain object. |
| `unknown_field` | An unknown key, when `strict` is `true`. |
| `ruleset_fail:[...]` | The field's rules failed. |
| `custom_type_verifier_failed:<name>` | A custom verifier failed without an error code. Verifiers that return a code use their own. |
| `custom_type_verifier_bad_result:<name>` | A custom verifier didn't return a `Result`. |
| `custom_type_verifier_async:<name>` | A custom verifier returned a promise. |
| `exception` | A custom verifier or `transform` threw. |
| `empty_input_object`, `empty_schema_object`, `field_count_...` | A flag check failed. |

## Standard Schema
Schemas implement [Standard Schema](https://standardschema.dev), so libraries that accept one accept a `Schema`. Failed results have one issue with the error code as its message and the field path as its path.

```typescript
userSchema['~standard'].validate({id: 5});
// {issues: [{message: 'schemas:User.id|field_does_not_support_value_type:number', path: ['id']}]}
```

## Logging
Pass any logger with an `error` method as `log` to log exceptions thrown by custom verifiers and `transform`. It's optional.

```typescript
const schema = new Schema({name: 'S', fields: {a: 'string'}, log: console});
```
