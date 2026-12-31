---
name: verify
description: Build @toreda/verify and drive it as a consumer through the package boundary (dist/index.cjs).
---

# Verifying @toreda/verify

Library package — the surface is the public export (`package.json` main → `dist/index.cjs`, ESM → `dist/index.mjs`).

## Build

- `pnpm build:dev` (tsdown, no clean, no declarations) is the fast build. `pnpm build:prod` also
  cleans `dist/` and emits `.d.cts` / `.d.mts`. Both take ~20 s.
- Type check separately with `npx tsc --noEmit -p tsconfig.json`.

## Drive

Write a CommonJS script in the scratchpad and `require` the package root (not `./src/...`):

```js
const {Ruleset, verify, verifierResult} = require('g:/Projects/Toreda/verify');

const rs = new Ruleset();
const v = rs.value();
rs.add(v.must.be.equalTo('cheese'));
const result = await rs.verify('cheese'); // frozen ReportResult<VerifierResult>
// result.ok, result.errorCode, result.data.outcome, result.data.summary.counts, result.data.failedMatchers
```

- `Ruleset.verify()` delegates to the `verify()` executor in `src/verify.ts`, so driving a
  Ruleset exercises the executor end-to-end.
- `verify()` is also exported directly; custom collection items only need an async
  `verify(value, flags)` returning `ReportResult<VerifierResult>` (build ctx with `verifierResult({name})`,
  wrap with `reportResult(ctx, ok)`).
- Flags worth probing: `{maxFails, maxErrors}` (defaults 0 in `src/defaults.ts`). Flags cascade
  into sub-verifiers. `maxFails` limits failed matchers across the whole tree: each result's
  `counts.failTotal` sums failed matchers below it (a failed statement adds all of its failed
  matchers, an `or` statement only one side's), and `forgivenFails` equals `failTotal` on pass.

## Gotchas

- `ruleset.value()` returns a plain `Rule`. Its `is`, `must`, `has`, `contains`, `does`, and
  `matches` getters each add a new statement to that rule, so `ruleset.add(...)` copies the
  statement of the block it is given into a new rule.
- Statements, rules, and matchers have an internal `check()` that skips creating a result object; `verify()` wraps it.
  Overriding `verify` (subclass or `jest.spyOn`) makes `canCheck()` false so the override is used.
- jest tests exist but are CI's job — verify via the package surface instead.
