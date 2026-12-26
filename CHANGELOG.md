# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
* Schema option `strict` now works. When `true`, input keys without a matching schema field fail verification with `unknown_field`.
* Schema field `defaultValue` is used in verified output when an optional field is absent from input. The default is verified against the field's types and rules.
* Custom type verifier functions can be registered in schema init with `custom.verifiers`.
* Verify flag `failOnEmptySchema` fails verification when the schema has no fields.
* Built-in schema types `BigInt`, `double`, `iterable`, and `time` now verify values. They were listed as supported but always failed.
* Schema output transformers receive the schema path as an optional third argument `tracer`. The default transformer uses it to start the path in its error codes.
* `schemaVerifiedMk` creates a map tagged as verified schema output and `isSchemaVerified` checks for the tag. Maps returned by `schema.verify` are tagged.

### Changed
* **Breaking:** Schema array types are enforced. Fields with type `type[]` only accept arrays and fields with type `type` no longer accept arrays. Array items match array types only, so `null` items need `null[]`.
* **Breaking:** Schema constructor throws when a field name is empty or used by more than one field.
* **Breaking:** Schema data objects must be plain objects or class instances. Built-in object types like `Date` and `Map` are rejected.
* `strict` schema option defaults to `false`. It previously defaulted to `true` but had no effect.
* Empty schemas fail with `empty_schema_object` only when flag `failOnEmptySchema` is set. Flag `failOnEmptyInputObject` no longer triggers it.
* Verify flags `failOnEmptyInputObject` and `failOnEmptySchema` also apply to child schemas.
* Schema rules are not applied to `null` values accepted by a field's types.
* `verifyAndTransform` errors `null_transform_output` and `exception` use the schema path as their entity.
* `custom.verifiers` in schema init is a record of verifier functions keyed by type ID. It was a single function and was never used.
* **Breaking:** Custom type IDs must be unique across schemas and verifiers. IDs that are empty, match a built-in type, or end with a type operator (`?` or `[]`) are rejected. Rejected registrations are logged with the reason.
* **Breaking:** `CustomTypes` properties `schemas` and `verifiers` are read-only maps. Register types with `registerSchema` and `registerVerifier`.
* **Breaking:** `CustomTypes.verifyValue` arguments are now `(type, value, tracer, base)`. Its error codes use the full field path.
* `CustomTypes.reset` restores the types registered by the constructor instead of removing all types.
* **Breaking:** `transformVerifiedField` only transforms a nested `Map` into an object when the map is tagged as verified schema output. Untagged maps are field values and are returned as-is. Create tagged maps with `schemaVerifiedMk`.
* `transformVerifiedField` fails when a nested field fails. Nested failures were replaced with `null`.
* **Breaking:** `transformVerified` fails with `nonmap_argument` when input is not a `Map` and with `nonstring_field_name` when a key is not a string. Strings, arrays, and sets were transformed as if they were maps.
* `transformVerified` error code `exception` no longer includes the exception message. The message is logged.

### Fixed
* Optional type operator `?` now makes a field optional. `type[]?` is parsed as an optional array.
* `schema.verify` returns a failed result instead of throwing when called without arguments or when a field name is empty.
* Schema fields named after inherited object members like `toString` no longer read the inherited member as the field value.
* Schemas no longer log an error for each type in a field's types that doesn't match when another type does.
* Field errors for values matching a child schema type now report the error from inside the child schema.
* Creating a schema field no longer changes the `types` array passed in by the caller.
* Custom type schemas that throw during verification fail with `exception` instead of rejecting.
* `Map` values of `iterable` fields are no longer converted to objects in transformed output.
* Verified fields named `__proto__` are set as a property of transformed output instead of replacing its prototype.
* Transforming verified output containing an array or map which contains itself fails with `circular_reference` instead of never completing.
* Transforming large arrays in verified output is much faster.
* Default transformer errors from `verifyAndTransform` include the schema path.
* Default transformer logs a failed field once instead of twice.
* Custom type verifiers that fail without an error code fail with `custom_type_verifier_failed`. Verifiers that don't return a `Fate` fail with `custom_type_verifier_bad_result`.
* Rules no longer pass when a matcher rejects a symbol value. Exceptions thrown while running a rule's matchers always count as errors.
* Failed matcher messages show the correct value and label when `verify` calls on the same ruleset overlap.
* Failed matcher messages only include the matcher's own arguments. Chained matchers included arguments from the whole chain.
* Failed matcher messages show `null` values as `null` instead of `undefined`.
* `Tracer` no longer shares `params` with child tracers or changes `path` and `params` arrays passed in by the caller.
* `Tracer` functions `reset` and `clearTarget` clear values provided at construction.
* `Tracer.addPath` logs the actual error message.
* Rules `has.length.lessThan` and `has.length.equalTo` check the value's length. They checked the value itself.
* `equalTo` compares every array item. The last item was ignored, so `[1, 2]` was equal to `[1, 3]`.
* `has.length` rules fail for values without a length. Numbers were compared as if they were the length.
* `not` only inverts the matcher it's used with. It also inverted every matcher after it in the chain, e.g. `is.not.empty().and.has.length.lessThan(10)`.
* `has.length` no longer applies to matchers after it in the chain, e.g. `has.length.greaterThan(2).and.is.greaterThan(5)`.
* Creating rules is several times faster.
## [0.14.0] - 2026-09-14

## Dependencies
* Updated typescript to `v6`. Project is not yet ready for `v7` migration even though `v7` is available.
* Updated `@toreda/eslint` from `2.2.0` -> `3.1.0` which fixes `eslint` errors on build and cases where linting is skipped during build.

## [0.13.0] - 2026-01-18

### Added
* `odd` rule for rulesets - `value.is.odd()`
* `even` rule for rulesets - `value.is.even()`
* `greaterThanOrEqualTo` rule for rulesets. The previous usage of `value.greaterThan(value).or.equalTo(value)` still exists, but can be also used as a single call `value.is.greaterThanOrEqualTo(value)`.
* `lessThanOrEqualTo` rule for rulesets. The previous usage of `value.greaterThan(value).or.equalTo(value)` still exists, but can be also used as a single call `value.is.lessThanOrEqualTo(value)`.

### Changed
* Added dual CommonJS and ESM output.
* `@toreda/log` usage was converted to `LogLike` to enable `log` args to accept any object that satisfies the standard log method interface like the one `console` implements (e.g. `console.warn`, `console.info`, etc).

### Fixed
* Broken integer rule now works in `BlockIs` (e.g. `rule.is.`).
* Custom verifiers in Schema no longer reject input in some circumstances and should always work as expected.
* Schema fields now pass through `null` to the verified result when the field explicitly allows `null`. Previously, they came through as `undefined` if the input value was `null` even if the field allowed `null`.

## [0.12.3] - 2025-06-06
* Updated package dependencies.
* Removed yarn lock file and switched to `pnpm`.


## [0.12.2] - 2025-02-20
* Removed unnecessary debug output from schema validation functions.

## [0.12.1] - 2025-02-06
* Fixed recursive schema verification problem where verification failed after identifying a valid sub-schema type.

## [0.12.0] - 2025-01-11
* Fixed type errors that could occur with sub-schema fields and recursive verification.
* Schema fields with a custom schema type no longer share their parent's `TransformedT`. Schemas only transform `VerifiedT` -> `TransformedT` when data verification succeeds. Transform functions can produce any value as long as it's of type `TransformedT`, but there's no guarantee that a schema's `TransformedT` has any TypeScript type relationship to the `TransformedT` of a child schema property.
* Custom Type names used schema fields are now preprocessed to support additional shorthand in type names. Previously allowing `MyType[]` and `undefined` required two field entries, but can now be reduced to `MyType[]?`.
* Fixed 'undefined' types not being accepted when explicitly allowed in some cases.
* Minor package updates.
* Removed some comment tags causing doc generation errors.
* Changed `allowEmptyInputObject` flag to `failOnEmptyInputObject` used in `SchemaVerifyInit` to better describe the flag's purpose.

## [0.11.2] - 2024-06-14
* Fixed 'undefined' types not being accepted when explicitly allowed in some cases.

## [0.11.1] - 2024-06-14
* Fixed sub-schema array processing not bubbling up their error state to the final verification result. Schema elements that failed to verify would not be added to the verified output, but would not report the failure.

## [0.11.0] - 2024-06-13
* Added support for arrays + recursive schemas together.
* Fixed type error caused by generic type mismatch.

## [0.10.0] - 2024-05-29

### Added
* Schemas support recursive verification.

### Changed
* `schemaSimpleOutputTransform` became `simpleOutputTransform`.

## [0.9.0] - 2024-04-17

### Changed
* `SchemaField` from the previous version became `SchemaFieldData` and is the same except for `nullable` being removed. `SchemaField` is now a class instantiated using `SchemaFieldData`.

### Removed
* Unused helpers for schema type checks removed.
* `nullable` removed from `SchemaField` in favor of adding `'null'` to field types.

## [0.8.0] - 2024-04-12
### Added
* Added `isUInt` type to package in place of importing from `@toreda/strong-types`.
* `schemaSimpleOutput` returns basic `string` key -> `Primitive` maps from schema input data and is now the default factory for Schemas unless `factory` is provided in schema init.

### Changed
* Removed `schemaVerify` flow. Schema verification now flows through the `Schema` object and using `schema.verify(...)`.

## [0.7.1] - 2024-04-10
## Fixed
* Added missing `typings` property to `package.json`.

## [0.7.0] - 2024-04-04

## Added
* Schema system with JSON-style rule config.

## Changed
* Major rule system refactor to rework and simplify usage.

## [0.6.0] - 2023-05-25
## Changed
* `chk` functions return the provided `value` argument as `fate.data`. Some `chk` functions now accept a generic type which defaults to unknown and is not required to call. No other existing aspects of the returned `fate` object have changed. `fate.data` was already present but was not set to anything.

---

## [0.5.4] - 2023-05-24
### Fixed
* Changed `value` arg from type validator-specific types like `string` to `unknown` in all stand-alone `chk` functions like `chkStringId` and `chkArrayEmpty`. Strict `value` types caused build errors when `value` *may* not be the expected type.

### Dependencies
* Updated all packages in `devDependencies` to the latest version.

---
## [0.5.3]
* *No notes available for release.*

---
## [0.4.1] - 2023-03-10
* Fixed issue in `chkStringId` where the result `Fate.success` was not set to `true`.

---

## [0.4.0]
* *No notes available for release.*
---

## [0.3.1] - 2022-05-16
### Fixed
* Resolved issue preventing package install via `npm install @toreda/chk`.

### Updates
* Project dependencies updated to latest available.

---

## [0.3.0]

### Added
* First version of validator chains in place.
* Expanded test coverage for all classes.

---

## [0.1.0]
* *No notes available for release.*

[Unreleased]: https://github.com/toreda/verify/compare/v0.14.0...HEAD
[0.13.0]: https://github.com/toreda/verify/compare/v0.12.3...v0.14.0
[0.13.0]: https://github.com/toreda/verify/compare/v0.12.3...v0.13.0
[0.12.3]: https://github.com/toreda/verify/compare/v0.12.2...v0.12.3
[0.12.2]: https://github.com/toreda/verify/compare/v0.12.1...v0.12.2
[0.12.1]: https://github.com/toreda/verify/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/toreda/verify/compare/v0.11.2...v0.12.0
[0.11.2]: https://github.com/toreda/verify/compare/v0.11.1...v0.11.2
[0.11.1]: https://github.com/toreda/verify/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/toreda/verify/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/toreda/verify/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/toreda/verify/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/toreda/verify/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/toreda/verify/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/toreda/verify/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/toreda/verify/compare/v0.5.4...v0.6.0
[0.5.4]: https://github.com/toreda/verify/compare/v0.5.3...v0.5.4
[0.5.3]: https://github.com/toreda/verify/compare/v0.4.1...v0.5.3
[0.4.1]: https://github.com/toreda/verify/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/toreda/verify/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/toreda/verify/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/toreda/verify/compare/v0.1.0...v0.3.0
[0.1.0]: https://github.com/toreda/verify/releases/tag/v0.1.0
