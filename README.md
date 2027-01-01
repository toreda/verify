![Toreda](https://content.toreda.com/logo/toreda-logo.png)

[![CI](https://img.shields.io/github/actions/workflow/status/toreda/verify/main.yml?branch=master&style=for-the-badge)](https://github.com/toreda/verify/actions) [![npm](https://img.shields.io/npm/v/@toreda/verify?style=for-the-badge)](https://www.npmjs.com/package/@toreda/verify) [![license](https://img.shields.io/github/license/toreda/verify?style=for-the-badge)](https://github.com/toreda/verify/blob/master/LICENSE)

# `@toreda/verify`
Type-safe validation for TypeScript. Define object schemas and get their types inferred, write rules that read like plain English, and use standalone checks that get the edge cases right.

* **Inferred types that stay narrow.** A schema's output type comes from its fields. A `uint` field is a `UInt`, an enum is `'admin' | 'member'`, and a custom type like `phone` is its own type, so a plain `string` can't be passed where a verified `phone` is expected. Typos in field types are compile errors.
* **Typed rules.** `value.is.greaterThan(0).and.is.lessThan(100)`. Matchers a value type can't use, like `greaterThan` on a `string`, are compile errors.
* **Standard Schema.** Schemas and rulesets work with libraries that accept [Standard Schema](https://standardschema.dev), like tRPC, TanStack Form, react-hook-form, and Hono.
* **JSON Schema output.** `schema.toJsonSchema()` describes a schema for API docs and model tool definitions, as draft 2020-12 or draft-07.
* **Every error at once, in words.** Schemas check every field, array item, and nested object, and return each error with its path and a readable message like `Expected a string, received an integer`.
* **Strict by default.** `NaN` and `Infinity` are never numbers, URL checks reject `javascript:` links, result objects are frozen, and schemas stop after 1,000 errors, so hostile input can't grow the result without limit.
* **Common formats built in.** Email addresses, UUIDs, ISO dates and date-times, and `Date` objects, each as a type name, a type guard, and a matcher.
* **Synchronous, with no runtime dependencies.**

## Install
```bash
npm install @toreda/verify
```

Requires Node.js 22 or later, and TypeScript 5.3 or later. It uses no Node.js APIs, so it also runs in browsers, Deno, Bun, and edge runtimes that support ES2022.

## Quick start

### Schemas
```typescript
import {Schema, type Infer} from '@toreda/verify';

const userSchema = new Schema({
	name: 'User',
	fields: {
		id: 'string',
		age: 'uint?',
		email: 'string | null',
		tags: 'string[]',
		role: {types: 'role?', defaultValue: 'member'}
	},
	custom: {enums: {role: ['admin', 'member']}}
});

type User = Infer<typeof userSchema>;
// {id: string; email: string | null; tags: string[]; role: 'admin' | 'member'; age?: UInt}

const result = userSchema.verify(input);
if (result.ok) {
	result.data.role; // 'admin' | 'member'
} else {
	result.errors; // every error, each with message, errorCode, and path
	result.errors[0].message; // 'Expected a string, received an integer'
	result.errors[0].path; // ['tags', 1]
}
```

### Rulesets
```typescript
import {Ruleset} from '@toreda/verify';

const percent = new Ruleset('int');
const value = percent.value();
percent.add(value.is.greaterThanOrEqualTo(0).and.is.lessThanOrEqualTo(100));

const result = percent.verify(input);
if (result.ok) {
	result.data; // Int
} else {
	result.report.messages; // ['Must be at most 100']
}
```

### Checks
```typescript
import {isPositiveInt, verifyUrl} from '@toreda/verify';

isPositiveInt(5); // true. Type guard for PositiveInt.

const url = verifyUrl(input);
if (url.ok) {
	url.data; // string, an absolute http or https URL
}
```

## Results
Schemas, rulesets, and checks all return a frozen `Result`. Checking `ok` narrows `data`: it's the verified value when `ok` is `true`, and `null` with an `errorCode` when `ok` is `false`. Only the result is frozen, not `data`: schemas return new objects and arrays, but values like a `Date` are the ones you passed in, and rulesets and checks return the value you passed. Failed schema results also have `errors`, with every field that failed and where, and ruleset results have `report`, which describes every rule.

## Compared with Zod and Valibot
| | `@toreda/verify` | Zod | Valibot |
| --- | --- | --- | --- |
| Schema style | A config object with type names, like `age: 'uint?'` | Chained methods, like `age: z.number().int().optional()` | Composed functions, like `age: v.optional(v.number())` |
| Async validation | No, synchronous only | Yes | Yes |
| Coercion, like `'42'` to `42` | No | Yes | Yes, with a transform |
| Unknown object keys | Fail by default. `strict: false` ignores them. | Stripped by default | Stripped by default |
| Integer types | `int` and `uint` infer as `Int` and `UInt`, so a plain `number` isn't accepted where they're expected | Infer as `number` | Infer as `number` |
| Standard Schema | Yes | Yes | Yes |
| Runtime dependencies | None | None | None |

Use `@toreda/verify` for synchronous validation of JSON-like data (plain objects, arrays, and the built-in [type names](guides/types.md)) when you want:
* Unknown keys, `NaN`, `Infinity`, and non-`http` URLs rejected unless you allow them.
* Narrow inferred types, like `UInt` and branded custom types, without extra annotations.
* Rules that read as sentences, like `value.is.greaterThan(0).and.is.lessThan(100)`.
* Error messages and schema error codes that never include the value, so they're safe to log.
* Standalone checks that tree-shake to the functions you import. One check is about 130 bytes gzipped, and a full `Schema` is about 15 KB.

Use Zod or Valibot when you need async validation, coercion of form or query-string input, or their larger ecosystem of integrations and examples. Valibot is also built for the smallest possible bundles. All three implement Standard Schema, so they can be used in the same project.

## Guides
* [Schemas](guides/schemas.md): fields, optional fields, defaults, enums, nested objects, records, tuples, object variants, recursive schemas, custom types, rules, checks across fields, and JSON Schema output.
* [Rulesets](guides/rulesets.md): writing rules, chaining with `and` / `or`, every matcher, and reports.
* [Type names](guides/types.md): the built-in type names used by schemas and type rules.
* [Checks and predicates](guides/checks.md): `verify*` checks and `is*` type guards.
* [Migrating to 1.0](guides/migrating.md): changes from 0.x.
* [API reference](https://toreda.github.io/verify/): every export, with its types and docs.

Changes in each release are in the [CHANGELOG](CHANGELOG.md).

## Contributing
Bug reports and pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems privately, as [SECURITY.md](SECURITY.md) describes.

## License
[MIT](LICENSE) &copy; Toreda, Inc.
