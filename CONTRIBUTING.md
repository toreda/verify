# Contributing to `@toreda/verify`
Thanks for helping. Bug reports, fixes, docs, and new checks are all welcome.

## Reporting bugs and ideas
* **Bugs:** open an issue with the bug report form. A short code sample that shows the problem helps most.
* **Ideas:** open an issue with the feature request form before starting large changes, so we can agree on the API first.
* **Security problems:** don't open a public issue. See [SECURITY.md](SECURITY.md).

## Setup
You need Node.js 22 or later and pnpm. The pnpm version is set in `package.json`, so [Corepack](https://nodejs.org/api/corepack.html) can install the right one.

```bash
git clone https://github.com/toreda/verify.git
cd verify
pnpm install
```

## Checks
Run these before opening a pull request. CI runs all of them except `pnpm lint`, on Node.js 22 and 24.

| Command | What it does |
| --- | --- |
| `pnpm test` | Runs the tests with coverage. |
| `pnpm typecheck` | Type checks the source and the tests, including the compile-time tests in `tests/types.spec.ts`. |
| `pnpm lint` | Runs ESLint and Prettier. |
| `pnpm build` | Builds `dist/`. |
| `pnpm typecheck:compat` | After `pnpm build`, type checks `compat/consumer.ts` against the built package with TypeScript 5.3, the oldest version supported. |

## Making changes
* **Tests:** every change needs tests. Tests live in `tests/`, in the same path as the file they test, like `tests/is/email.spec.ts` for `src/is/email.ts`. Type-level behavior, like inferred types and compile errors, goes in `tests/types.spec.ts`.
* **File names:** source files are named one word per path segment, like `src/is/positive/int.ts` for `isPositiveInt`. Don't name a source file `spec.ts`: Jest runs every `spec.ts` as a test suite.
* **Correctness first:** if a test expects wrong behavior, fix the behavior and the test.
* **Predicates** return `true` or `false` and never throw. Number predicates reject `NaN` and `Infinity`.
* **Docs:** update the guides in `guides/`, the README, and `llms.txt` when you change the public API.
* **CHANGELOG:** add an entry under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md). Start entries that break existing code with `**Breaking:**`.
* **Dependencies:** the package has no runtime dependencies. Keep it that way, or explain why in the pull request.

## Pull requests
Keep each pull request to one change, and describe what it changes and why. The pull request template lists the checks.

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
