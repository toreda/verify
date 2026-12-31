# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
* Result types `Result`, `ResultOk`, `ResultFail`, and `ReportResult`, and helpers `resultOk`, `resultFail`, `reportResult`, and `isResult`.
* `isUrl` checks whether a value is an absolute `http` or `https` URL, using the same rules as `verifyUrl`. Type guard for `string`.
* Branded number types `ComparableNumber`, `FiniteNumber`, `Int`, `UInt`, `NegativeInt`, and `PrimeInt`. Each is assignable to the types it's nested in and to `number`.
* `is.NaN()` matcher checks whether a value is `NaN`. Other matchers exclude `NaN`, so this is the way to check for it on purpose. Factory `matcherMkNaN` is exported.
* Exported helpers `typeValue` and `typeNullValue`. They return the first of `values` that passes a test function, otherwise `fallback` when it passes too, otherwise `null`, so the result is always a valid value or `null`. `typeNullValue` also accepts `null` values. Test functions have type `TypeValueTest`.
* `verifyUrl` flag `schemes` sets the allowed URL schemes, e.g. `{schemes: ['https', 'myapp']}` to allow deep links. Letter case and a trailing `:` are ignored. URLs with schemes other than `http`, `https`, `ws`, `wss`, and `ftp` don't need a host, so `myapp:open` and `mailto:a@example.com` pass when their scheme is allowed. Flags type `VerifyUrlFlags` is exported.
* Schema option `strict` now works. When `true`, input keys without a matching schema field fail verification with `unknown_field`.
* Schema field `defaultValue` is used in verified output when an optional field is absent from input. The default is verified against the field's types and rules.
* Custom type verifier functions can be registered in schema init with `custom.verifiers`.
* Verify flag `failOnEmptySchema` fails verification when the schema has no fields.
* Built-in schema types `BigInt`, `double`, `iterable`, and `time` now verify values. They were listed as supported but always failed.
* Schema output transformers receive the schema path as an optional third argument `tracer`. The default transformer uses it to start the path in its error codes.
* `schemaVerifiedMk` creates a map tagged as verified schema output and `isSchemaVerified` checks for the tag. Maps returned by `schema.verify` are tagged.
* `contains` rules check `Set` and `Map` values. `Map` elements are its values.
* `type` and `atLeastOneType` support the schema type names `float`, `double`, `BigInt`, `iterable`, `time`, and the `?` operator, plus `array`, `object`, `function`, and `symbol`.
* `is.type`, `atLeastOneType`, `haveProperty`, `havePropertyWithType`, `between`, `oneOf`, `noneOf`, and `allOf` failure messages include their arguments.
* Verifier result count `failTotal` has the number of failed matchers, whether forgiven by `maxFails` or not.
* Matcher data option `argsValid` makes a matcher always fail, even with `not`, and option `supports` makes it fail for values it can't check.
* Exported helpers `valueIsType`, `valueTypeSupported`, `hasProperty`, `isPropertyKey`, `isCollection`, `collectionItems`, `collectionSize`, `isIpv4Addr`, `isIpv4Quads`, `isIpv6Addr`, `isNumberComparable`, `verifyCheck`, `verifierCheckFate`, and `verifierCountsPct`.
* HTML5 tags `a`, `abbr`, `address`, `datalist`, `dd`, `math`, `search`, and `slot`, and the HTML 4 tags `acronym`, `applet`, `big`, `center`, and `isindex`. The list already had other HTML 4 tags like `font`.

### Changed
* **Breaking:** Failed matcher messages describe the matcher as written. They include `not`, so `is.not.lessThan(5)` reads `value (1) is not < 5` instead of `value (1) is < 5`. Matchers after `and` or `or` describe only their own part, so `is.greaterThan(0).and.is.lessThan(100)` reads `value (150) is < 100` instead of `value (150) is > is < 100`. Messages no longer include the `[N items]` path count, and `does.contain` reads `does contain` instead of `does contains`.
* **Breaking:** `powOf(value, base)` checks whether `value` is `base` raised to a whole number exponent, 0 or greater. Results no longer depend on rounding errors, so `powOf(1000, 10)` and `powOf(125, 5)` return `true`. `1` is a power of every base, negative bases work, and negative exponents don't count, so `powOf(0.5, 2)` returns `false`. The second argument is renamed `base` from `exponent`.
* The published package only has `dist`, the README, the license, the changelog, and the copyright notice. It included build, test, and editor config files and a test report.
* **Breaking:** Results are frozen plain objects instead of `Fate` objects from `@toreda/fate`. Read `ok` and `errorCode` as properties instead of calling `ok()`, `errorCode()`, or `success()`. Results can be read but not changed.
  * Checks, schemas, transforms, and custom types return `Result<T>`: `{ok: true, data: T, errorCode: ''}` or `{ok: false, data: null, errorCode}`. Checking `ok` narrows `data`.
  * Rulesets, rules, statements, matchers, and `verify` return `ReportResult<VerifierResult>`: `data` always has the report, `ok` is `true` only when verification passed, and `errorCode` is set only when it threw.
  * Custom type verifiers return a `Result`, built with `resultOk` or `resultFail`. They can return it directly or in a promise.
  * `verifierCheckFate` is renamed `verifierCheckReport`. `statement.addMatcher` returns `Result<true>`. `verifyStringId` returns `Result<string | null>`.
* **Breaking:** Type `url`, used by schema fields and `type('url')`, matches only absolute `http` and `https` URLs, using the same rules as `verifyUrl`. It matched any string the URL parser accepted, including `javascript:`, `mailto:`, and `ftp:` URLs and values with surrounding whitespace.
* **Breaking:** Values held in `@toreda/strong-types` wrappers are plain fields. Read them without calling them, and set them by assigning.
  * `Tracer` properties `targetObjName`, `targetPropName`, and `targetPropValue` are `string` fields, and `value` is an `unknown` field. Use `tracer.targetObjName` instead of `tracer.targetObjName()`, and `tracer.targetObjName = 'x'` instead of `tracer.targetObjName('x')`. `reset()` sets `value` to `undefined`.
  * `SchemaConfig.strict` is a `boolean`. `SchemaConfig` no longer extends `StrongMap`, so it has no `parse` or `jsonify` methods.
  * `SchemaVerifyConfig` properties `failOnEmptyInputObject`, `failOnEmptySchema`, and `skipFirstTracerChild` are `boolean`, and `minFieldCount` and `maxFieldCount` are `number`. Invalid flags still fall back to defaults. Values don't change after construction, so `reset()` does nothing.
  * `MatcherCallable.id` and `matcherMkId` return a `string`.
* **Breaking:** Number type guards narrow to branded number types instead of `number`: `isNumber`, `isNumberFinite`, and `divisible` to `FiniteNumber`, `isNumberComparable` to `ComparableNumber`, `isInt` to `Int`, `isUInt`, `isIntPos`, and `positiveInteger` to `UInt`, `isIntNeg` and `negativeInteger` to `NegativeInt`, and `isPrimeInt` to `PrimeInt`. A `false` result no longer narrows a value typed `number` to `never`. Branded values work anywhere a `number` does.
* **Breaking:** `collectionSize` and `collectionItems` accept any value and return `null` when it is not an array, `Set`, or `Map`. Their return types are `number | null` and `Iterable<unknown> | null`.
* `isArray`, `isString`, `isIterable`, `isUInt`, `positiveInteger`, `negativeInteger`, and `isIpv4Quads` are type guards, so callers don't need casts after them.
* `isIpv4Quads` accepts any value and returns `false` for values that aren't strings.
* **Breaking:** `contains.oneOf`, `allOf`, and `noneOf` treat a list containing `NaN` as an invalid argument, so the rule always fails, even with `not`, and its message ends with `(invalid arguments)`. `NaN` elements never match, and `noneOf` fails when the value contains a `NaN` element. Use `is.NaN()` to check for `NaN`.
* **Breaking:** `equalTo` and the `equalTo` matchers return `false` when either value is `NaN`, including `equalTo(NaN, NaN)`. Arrays with `NaN` items are never equal.
* **Breaking:** `isNumber` returns `false` for `NaN`, `Infinity`, and `-Infinity`. `number` means a usable number, which calculations can safely use. It is now a type guard for `number`. `matchesType` and `matchesAnyType` don't match these values for type `number`.
* **Breaking:** `positiveInteger` and the `is.positiveInteger()` matcher return `true` for `0`, matching `isIntPos`. `0` is a positive integer.
* **Breaking:** Removed type name `dbl` and `dbl[]`. Use `double` instead. Fields and `type` rules that use `dbl` fail as unsupported types.
* **Breaking:** `ok()` on results from `ruleset.verify`, `rule.verify`, statement and matcher `verify`, and the `verify` executor is `true` only when the outcome is `pass`. It was `true` whenever verification finished without an exception, even when rules failed, so `if (result.ok())` accepted invalid values. Check `errorCode()` to tell an exception apart from a failed rule.
* **Breaking:** `verifyUrl` checks that the value is an absolute URL using an allowed scheme. It only checked the length of the string, so values like `'not a url'` and `'javascript:alert(1)'` passed. Only `http` and `https` are allowed by default. Values are trimmed unless flag `notrim` is `true`. Values with whitespace, control characters, or backslashes fail, and so do `http`, `https`, `ws`, `wss`, `ftp`, and `file` URLs without exactly `//` after the scheme, like `https:example.com` and `https:///example.com`. Schemes that aren't allowed fail with `unsupported_value`.
* `verifyUrl` default max length is 2048 characters instead of 100.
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
* **Breaking:** `contains` rules check the elements of an array, `Set`, or `Map`. They compared the whole value, so `contains.oneOf(['a', 'b'])` passed for `'a'` and `contains.atLeast(2)` passed for `5`. Other values now fail, even with `not`. To check whether a value is one of several values, use `is.equalTo('a').or.is.equalTo('b')`.
* **Breaking:** `or` passes when the matchers before it or the matchers after it pass. It acted like `and`. `and` is evaluated first, so `a.or.b.and.c` is `a || (b && c)`.
* **Breaking:** `type('type[]')` checks every array item. It failed for every non-empty array. `atLeastOneType(['type[]'])` also checks the items, instead of accepting any array.
* **Breaking:** `type` and `atLeastOneType` follow schema type rules: `number` doesn't match `NaN` or infinite numbers and `object` doesn't match `null` or arrays. `type` fails for unsupported type names, even with `not`. `atLeastOneType` ignores unsupported names, except with `not`, where they make it fail.
* **Breaking:** `haveProperty` passes for properties whose value is `undefined`, and fails for members every object has, like `toString`, unless the object defines its own. `havePropertyWithType` accepts all type names supported by `type`. It only worked for `string`.
* **Breaking:** `ipv4addr` rejects numbers above 255, numbers with leading zeros, and non-numeric parts like `a.b.c.d` and `1x.2.3.4`. `ipv6addr` rejects values like `hello` and `1.2.3.4`, and accepts addresses ending with an IPv4 address like `::ffff:192.168.1.1`.
* **Breaking:** `isHtml5Tag` returns `false` when the name has surrounding whitespace, like `' div '`.
* **Breaking:** `Html5Tag` type value `basefront` is renamed `basefont`.
* **Breaking:** `maxFails` limits the failed matchers across the whole ruleset. Each level forgave up to `maxFails` failed items, and a statement or rule that failed counted as 1 fail for its parent. So with `maxFails: 1`, a statement with 3 failed matchers passed.
* **Breaking:** `equalTo` returns `true` for `undefined` and `undefined`, and for the same object, function, or symbol on both sides. Nested arrays are compared by their items, so `[[1]]` equals `[[1]]`. Different objects like `{}` and `{}` are still not equal.
* **Breaking:** `isIterable` returns `true` for strings, including `''`. The `iterable` type in schemas and in `type` and `atLeastOneType` rules accepts strings.
* **Breaking:** `between` accepts `Infinity` and `-Infinity` as limits, so `between(-Infinity, 5, Infinity)` is `true`. `NaN` limits are invalid.
* **Breaking:** Matchers called with arguments they can't use fail, even with `not`. For example `is.not.divisibleBy(0)`, `is.not.greaterThan(NaN)`, `is.not.between(NaN, 10)`, and `has.length.equalTo('3')`. Their failure messages end with `(invalid arguments)`.
* **Breaking:** `greaterThanOrEqualTo` and `lessThanOrEqualTo` only pass for numbers. Equal non-numbers like `'a'` passed. The value must be finite, so `Infinity >= Infinity` fails, the same as `greaterThan`.
* `lessThan`, `greaterThan`, `lessThanEqualTo`, and `greaterThanEqualTo` accept `Infinity` and `-Infinity` as the limit. `lessThan(5, Infinity)` was `false`.
* Failed matcher messages for `uint`, `truthy`, and `atMost` use the matcher's own name. They used `isArray`, `havePropWithType`, and `<`. `integer`, `odd`, `even`, `positiveInteger`, and `negativeInteger` messages no longer end with `not_printable`.
* Values and arguments longer than 256 characters are shortened in failed matcher messages. A 5 MB string produced a 5 MB message.
* `ruleset.value()` returns a `Rule`. Each use of `is`, `must`, `has`, `contains`, `does`, or `matches` adds a new statement to it.

### Fixed
* Types `double` and `float` no longer match `Infinity` or `-Infinity`, as documented. They matched any number except `NaN`.
* `Codes.badArgFormat()` returns `bad_arg_format` instead of `missing` when no custom code is set. `verifyStringId` uses it when the `id` argument is not a string.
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
* `a.uint()` fails for `Infinity`.
* `atLeastOneType` with `not` inverts the result. `not` was ignored.
* `atLeastOneType` matches `int`, `url`, and `null`. They never matched.
* Statements created from a standalone `new Rule()` are verified. The rule passed for every value. Messages name the block used, like `is`, instead of `isNot`.
* `does` creates a new statement each time it is used. Rules created from one `ruleset.value()` with `does` shared one statement.
* `or.has` and `or.have` no longer throw. `or.contain` is available along with `or.contains`.
* `empty` returns `false` for `Map` and `Set` values with items, dates, other built-in objects, and bigints. It returns `true` for empty maps, sets, and binary data.
* `equalTo` compares bigints.
* `isIterable` returns `false` for numbers, booleans, symbols, and bigints without throwing and logging an error internally.
* `oneOf`, `noneOf`, and `allOf` check each element once instead of scanning the list, so long lists are much faster.
* Verifying rules is 2 to 10 times faster. Results are only wrapped in a `Fate` when returned to the caller, and `and` / `or` / `not` blocks are created when first used.
## [0.14.0] - 2026-09-14

## Dependencies
* Removed `@toreda/fate` and `@toreda/strong-types`. `@toreda/shared-types` is the only peer dependency.
* Removed `big.js` and `@toreda/time` from peer dependencies. Nothing imports `big.js`, and the `time` type checks `Time` objects by shape, so `@toreda/time` isn't needed.
* Removed `@toreda/log` from peer dependencies. It was listed by mistake: the library accepts any `LogLike` logger.
* Removed `@toreda/types`. Types it provided now come from `@toreda/shared-types`, which replaced it. Published type declarations imported `@toreda/types`, but it was only a dev dependency, so consumers got `Cannot find module '@toreda/types'` errors or `any` types.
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
