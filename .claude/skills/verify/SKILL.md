---
name: verify
description: Build @toreda/verify and drive it as a consumer through the package boundary (dist/index.cjs).
---

# Verifying @toreda/verify

Library package — the surface is the public export (`package.json` main → `dist/index.cjs`, ESM → `dist/index.mjs`). Everything is synchronous.

## Build

- `pnpm build:dev` (tsdown, no clean, no declarations) is the fast build. `pnpm build:prod` also
  cleans `dist/` and emits `.d.cts` / `.d.mts`. Both take a few seconds.
- `pnpm typecheck` type checks `src` and `tests`. `tests/types.spec.ts` holds compile-time checks
  (`@ts-expect-error`, `assertType`) for inferred schema types and typed matchers, so run it after
  changing types.

## Drive

Write a CommonJS script in the scratchpad and `require` the package root (not `./src/...`):

```js
const {Ruleset, Schema, resultOk, resultFail} = require('g:/Projects/Toreda/verify');

const rs = new Ruleset();
const v = rs.value();
rs.add(v.is.greaterThan(0).and.is.lessThan(10));
const result = rs.verify(50); // frozen ReportResult<T>
// result.ok, result.data (the value when ok), result.errorCode ('rules_fail'), result.report.outcome,
// result.report.summary.counts, result.report.failedMatchers

const user = new Schema({name: 'User', fields: {id: 'string', tags: 'string[]?'}});
user.verify({id: 1}); // {ok: false, errorCode: 'schemas:User.id|...', path: ['id']}
user['~standard'].validate({id: 'a'}); // Standard Schema: {value} or {issues}
```

For ESM, import `file:///G:/Projects/Toreda/verify/dist/index.mjs` (Windows needs a `file://` URL).
To check types as a consumer, type-check a `.ts` probe that imports `dist/index.mjs` with
`npx tsc --ignoreConfig --noEmit --strict --module esnext --moduleResolution bundler --skipLibCheck`.

- Flags worth probing: `{maxFails, maxErrors}` (defaults 0 in `src/defaults.ts`). `maxFails` limits
  failed matchers across the whole tree: each report's `counts.failTotal` sums failed matchers below
  it (a failed statement adds all of its failed matchers, an `or` statement only one side's), and
  `forgivenFails` equals `failTotal` on pass.
- Schema flags: `{minFieldCount, maxFieldCount, failOnEmptyInputObject, failOnEmptySchema}`.

## Gotchas

- `ruleset.value()` returns a plain `Rule`. Its `is`, `must`, `has`, `contains`, `does`, and
  `matches` getters each add a new statement to that rule, so `ruleset.add(...)` copies the
  statement of the block it is given into a new rule.
- Rules, statements, and matchers implement `check()`, which returns `{result, errorCode}` without
  creating a frozen result. `verify()` wraps it. Override `check` to customize an item.
- Schema field types are checked in the constructor: unknown types throw there, not in `verify`.
- jest tests exist but are CI's job — verify via the package surface instead.
