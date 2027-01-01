![Toreda](https://content.toreda.com/logo/toreda-logo.png)

[![CI](https://img.shields.io/github/actions/workflow/status/toreda/verify/main.yml?branch=master&style=for-the-badge)](https://github.com/toreda/verify/actions) [![npm](https://img.shields.io/npm/v/@toreda/verify?style=for-the-badge)](https://www.npmjs.com/package/@toreda/verify) [![license](https://img.shields.io/github/license/toreda/verify?style=for-the-badge)](https://github.com/toreda/verify/blob/master/LICENSE)

# `@toreda/verify`
Type-safe validation for TypeScript. Define object schemas and get their types inferred, write rules that read like plain English, and use standalone checks that get the edge cases right.

* **Inferred types that stay narrow.** A schema's output type comes from its fields. A `uint` field is a `UInt`, an enum is `'admin' | 'member'`, and a custom type like `phone` is its own type, so a plain `string` can't be passed where a verified `phone` is expected. Typos in field types are compile errors.
* **Typed rules.** `value.is.greaterThan(0).and.is.lessThan(100)`. Matchers a value type can't use, like `greaterThan` on a `string`, are compile errors.
* **Standard Schema.** Schemas and rulesets work with libraries that accept [Standard Schema](https://standardschema.dev), like tRPC, TanStack Form, react-hook-form, and Hono.
* **Every error at once, in words.** Schemas check every field, array item, and nested object, and return each error with its path and a readable message like `Expected a string, received an integer`.
* **Strict by default.** `NaN` and `Infinity` are never numbers, URL checks reject `javascript:` links, and results are frozen.
* **Synchronous, with no runtime dependencies.**

## Install
```bash
npm install @toreda/verify
```

Requires Node.js 22 or later, and TypeScript 5.0 or later for type inference. It uses no Node.js APIs, so it also runs in browsers, Deno, Bun, and edge runtimes that support ES2022.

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

const percent = new Ruleset<number>();
const value = percent.value();
percent.add(value.is.an.int().and.is.greaterThanOrEqualTo(0).and.is.lessThanOrEqualTo(100));

const result = percent.verify(input);
if (result.ok) {
	result.data; // number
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
Schemas, rulesets, and checks all return a frozen `Result`. Checking `ok` narrows `data`: it's the verified value when `ok` is `true`, and `null` with an `errorCode` when `ok` is `false`. Failed schema results also have `errors`, with every field that failed and where, and ruleset results have `report`, which describes every rule.

## When to use it
Use `@toreda/verify` for synchronous validation with strict defaults and readable rules, in projects that want few dependencies. Schemas verify JSON-like data: plain objects, arrays, and the built-in [type names](guides/types.md). If you need async validation, value coercion, or a large ecosystem of plugins, a library like Zod or Valibot is a better fit. Both work alongside this one through Standard Schema.

## Guides
* [Schemas](guides/schemas.md): fields, optional fields, defaults, enums, nested objects, records, tuples, object variants, custom types, and rules.
* [Rulesets](guides/rulesets.md): writing rules, chaining with `and` / `or`, every matcher, and reports.
* [Type names](guides/types.md): the built-in type names used by schemas and type rules.
* [Checks and predicates](guides/checks.md): `verify*` checks and `is*` type guards.
* [Migrating to 1.0](guides/migrating.md): changes from 0.x.

Changes in each release are in the [CHANGELOG](CHANGELOG.md).

## License
[MIT](LICENSE) &copy; Toreda, Inc.
