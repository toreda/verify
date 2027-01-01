# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2027-01-01

1.0.0 redesigns the API: schemas infer their types, verification is synchronous, rulesets are typed, and schemas and rulesets implement Standard Schema. See [Migrating to 1.0](guides/migrating.md).

### Added
* Schemas infer their output type from their fields. Get it with `Infer<typeof schema>`, and the input type with `InferInput`. Misspelled and unregistered field types are compile errors.
* **Breaking:** Unknown keys in a schema field's config object are errors. Keys like `optional`, `nullable`, and `default` were ignored, so `{types: 'string', optional: true}` was a required field without any sign. They're compile errors that name the key, and the constructor throws with what to use instead, like `Schema 'User' field 'age' has unknown option 'optional'. Add '?' to the type, like 'string?'.` Variants are checked the same way. Types `SchemaFieldOption`, `UnknownFieldOption`, and `UnknownVariantOption` are exported.
* **Breaking:** A `defaultValue` on a field that isn't optional is an error. The default was never used, and absent input failed with `missing_field_value`, which blamed the input for a mistake in the schema. It's a compile error, and the constructor throws with `Schema 'User' field 'role' has a default value but isn't optional, so the default would never be used. Add '?' to its type, like 'string?'.` A `defaultValue` of `undefined` is still no default. Type `DefaultNeedsOptional` is exported.
* Schema field option `arrayRules` checks an array as a whole, like `{types: 'string[]', arrayRules: [list.has.length.lessThanOrEqualTo(5)]}`, where `rules` check each item. There was no way to limit how many items a typed array has. Array rules are checked first, and an array that fails them isn't checked further, so a maximum length also limits the work done for its items. They need an array type like `'string[]'`: other fields are a compile error, and the constructor throws. Type `ArrayRulesNeedArrayType` is exported.
* Schema init `checks` verifies fields together, for rules no single field can express, like `{name: 'passwords_match', path: ['confirm'], message: 'Passwords must match', check: (data) => data.password === data.confirm}`. Checks receive the verified, typed fields, and run after every field passes and before `transform`. Each that fails adds an error with code `check_failed:<name>`, at its `path`. Nested schemas run their own checks. A check that returns a promise fails with `check_async:<name>`, another value that isn't a boolean with `check_bad_result:<name>`, and one that throws with `exception`. Type `SchemaCheck` is exported.
* `schema.toJsonSchema(flags?)` describes a schema as JSON Schema, for API docs, form builders, and model tool definitions. It returns a `Result` with a draft 2020-12 document, or draft-07 with flag `target`. Flag `io` picks the input or output type. It describes objects, arrays, tuples, records, variants, enums, unions, optional fields, default values, unknown keys, nested schemas, and `self`, and `rules`, `arrayRules`, and custom type rules where JSON Schema can: comparisons, lengths, `equalTo`, `oneOf`, `divisibleBy`, patterns, formats, `contains`, `haveProperty`, `not`, and `or`. It doesn't reject values `verify` accepts, apart from how JSON Schema counts string lengths and validators check formats: matchers it can't describe, like `satisfy`, accept any value, or fail with `json_schema_unsupported:rule:<matcher>` with flag `rules: 'strict'`. It doesn't describe `checks`. Parts without a JSON form, like `bigint` fields and custom verifiers, fail with `json_schema_unsupported:<what>`, or accept any value with flag `unsupported: 'any'`. Types `JsonSchema`, `JsonSchemaTarget`, and `SchemaJsonFlags` are exported.
* Schemas implement [Standard JSON Schema](https://standardschema.dev/json-schema): `schema['~standard'].jsonSchema` has `input` and `output` converters. Type `StandardJSONSchemaV1` is exported.
* `Schema.create(init)` creates a schema without throwing, for definitions TypeScript can't check, like ones loaded from a file or database. It takes the constructor's init and returns a frozen `Result`: `data` is the schema, or `errorCode` is `schemas:<name>|invalid_schema` and `message` is the message the constructor throws. Definitions written in code are checked and inferred like the constructor's. `SchemaInit` without type arguments is a definition with unknown fields, for `JSON.parse(text) as SchemaInit`. Types `SchemaCreateResult` and `SchemaCreateFail` are exported.
* Schemas stop after 1,000 errors. Schema init `maxErrors` sets the most errors one `verify` call collects. Verification stops when it's reached, so input with many invalid values can't make the result, or the work to build it, grow without limit. It counts every error in the result, including ones in nested objects, which use the root schema's limit. The default is `1000`. `0` is no limit, and `verify` flag `maxErrors` overrides it for one call. Failed schema results have `truncated`, which is `true` when the limit left errors out and `false` when `errors` has every error.
* Schemas and rulesets implement [Standard Schema](https://standardschema.dev), so libraries that accept one accept them. The types match `@standard-schema/spec` 1.1.0 without depending on it. Types `StandardSchemaV1` and `StandardTypedV1` are exported.
* **Breaking:** Rulesets take a base that checks the value's type before the rules run: a type spec like `new Ruleset('int')` or `new Ruleset('string | null')`, or a type guard like `new Ruleset(isPositiveInt)`. `data` and the Standard Schema output are typed by the base. Without a base, `data` is `unknown`: it was typed as the ruleset's value type even though nothing checked it, so a `Ruleset<string>` with only a length rule passed `['a']` as a `string`. A value that doesn't match the base fails with `rules_fail`, the rules don't run, and `maxFails` never forgives it. The constructor throws for an unsupported type spec. Types `RulesetConstructor`, `RulesetBase`, `TypeSpecInput`, `TypeSpecOutput`, and `Unbranded` are exported.
* Ruleset matchers are typed by the ruleset's value type. Matchers the type can't use, like `greaterThan` for a `Ruleset<string>`, are compile errors that name the reason. Matcher arguments are typed: `equalTo` takes the value type, `contains.oneOf` takes a list of elements, and missing arguments are errors.
* Ruleset verify flag `omitValues` leaves values out of `failedMatchers`, so `value (150) is < 100` reads `value is < 100`.
* **Breaking:** Schema rule error codes don't include the value, so `ruleset_fail:[User.password.length (hunter2) has > 8]` is now `ruleset_fail:[User.password.length has > 8]`. Error codes are often logged and stored, and values like passwords shouldn't be.
* Readable error messages. Schema errors have `message`, like `Required`, `Expected a string, received an integer`, or `Length must be less than 4`, and Standard Schema issues use it, for schemas and rulesets. Messages never include the value. Ruleset reports have `messages`, a readable message for each failed matcher. Schema field config `message` replaces the messages of a field's errors.
* Schemas collect every error, up to `maxErrors`. Failed results have `errors`, with an `errorCode` and `path` for each field, array item, item rule, and nested object that failed, and Standard Schema results have one issue for each. `errorCode` and `path` are the first error's. Problems with the input as a whole, like input that isn't an object or a failed field count, still stop verification at once. Schema init `allErrors: false` stops at the first error, and `verify` flag `allErrors` overrides it for one call. Types `SchemaResult`, `SchemaResultFail`, and `SchemaError` are exported.
* Failed schema results have `path`, the field names and array indexes from the root to the value that failed, like `['tags', 1]`. `resultFail(errorCode, path)` sets it.
* Schema field types can be written as unions, like `'string | null'` or `'int | string[]?'`, in place of lists like `['string', 'null']`. Both forms can be mixed. Each member is checked like a list entry, and in TypeScript, a misspelled member is a compile error that names it. An empty member, like in `'string |'`, makes the constructor throw. Rule matchers `is.type`, `must.match.type`, and `must.havePropertyWithType`, and `valueIsType` and `valueTypeSupported`, accept unions too. Types `TypeUnionSpec`, `InvalidUnion`, and `MatcherTypeSpec` are exported.
* Schema object variants. A field with an `object` type takes `discriminator` and `variants`, like `{discriminator: 'kind', variants: {card: {fields: {...}}, bank: {schema: bankSchema}}}`. The discriminator's value picks the variant that verifies the object, and the field infers as a discriminated union. A missing discriminator fails with `missing_field_value`, and one that names no variant with `value_not_in_variants:<key>`. Type `SchemaVariant` is exported.
* Common formats. Type names `email`, `uuid`, `isodate`, `isodatetime`, and `date`, predicates `isEmail`, `isUuid`, `isIsoDate`, `isIsoDateTime`, and `isDate`, and matchers `is.an.email()`, `is.a.uuid()`, `is.an.isoDate()`, and `is.an.isoDateTime()`. `email` uses the rules browsers use for `<input type="email">`, `uuid` follows RFC 9562, `isodate` is a real `YYYY-MM-DD` date, `isodatetime` is an RFC 3339 date and time with a required offset, and `date` is a `Date` object holding a real time. Verified values infer as brands `Email`, `Uuid`, `IsoDate`, and `IsoDateTime`, or as `Date`, which are exported. **Breaking:** custom types can't use these names.
* Recursive schemas. Type name `self` refers to the schema being defined, like `kids: 'self[]?'` or `next: 'self | null'`, and its type is inferred, like `{label: string; kids?: Node[]}`. In inline objects and variants it refers to the outermost schema. `self` values are verified with the schema's fields, without its `transform`. An object that contains itself fails with `circular_reference`. Custom types can't be named `self`.
* Verify flag `maxDepth`, the most objects that can be nested in each other, defaults to `256`. Deeper input fails with `max_depth_exceeded` instead of exhausting the call stack. `0` turns it off.
* Schema custom types. Register types that narrow a built-in type in `custom.types`, like `{phone: {base: 'string', rules: [...], verify?}}`. A value must match the base type, pass the rules, then pass `verify` when it's set. `base` can also be another custom type, like `{mobile: {base: 'phone', rules: [...]}}`: the value is verified as a `phone` first, and fields infer it as both brands. Values that fail the rules fail with `custom_type_rules_fail:<name>:[...]` and message `Invalid <name>`. Type `SchemaCustomType` is exported.
* Schema fields infer custom types as brands named after the type, like `Branded<string, 'phone'>`, so a plain `string` isn't a `phone`. Type `Branded` is exported.
* Schema tuples. A field with an `array` type takes `items`, a spec for each position, like `{types: 'array', items: ['string', 'int?']}` for `[string, number?]`. Each item is verified like a field, with its index in the path. Only the last items can be optional, and arrays with more items fail with `tuple_item_count_<count>_exceeds_max_<max>`.
* Schema records. A field with an `object` type takes `values`, a field spec every value must match, like `{types: 'object', values: 'int'}` for `Record<string, number>`. Each value is verified like a field, with its key in the path.
* Inline nested objects. A schema field with an `object` type takes `fields`, like `{types: 'object?', fields: {zip: 'string'}}`, or an existing `schema`, without registering it in `custom.schemas`. Nested fields are verified and inferred like top-level ones, can use the schema's custom types, and use its `strict` setting. Operators work as usual, so `'object[]'` is an array of these objects.
* Schema enums. Register lists of allowed values in `custom.enums`, like `{role: ['admin', 'member']}`, and use their names as field types. The field's type is the union of the values, like `'admin' | 'member'`. Values that aren't listed fail with `value_not_in_enum:<name>`. Type `SchemaEnumValue` is exported.
* Matcher `is.oneOf(list)`, also `must.be.oneOf(list)`, checks whether a value is one of the listed values. The list is typed by the ruleset's value type.
* Matcher `must.satisfy(predicate, label?)` checks a value with a custom predicate. The predicate receives the value as `unknown` and must return a boolean. Other results, like promises, and exceptions are errors, so they never pass, even with `not`. `label` names the predicate in failure messages and defaults to its function name.
* Failure messages of matchers that throw end with the reason, like `value (1) must satisfy isSlug (error: table missing)`. They were the same as messages for matchers that failed, so errors couldn't be told apart from failures or diagnosed from the message.
* `and` and `or` accept `must`, so `must.satisfy` and the other `must` matchers can follow them, like `is.type('string').and.must.satisfy(isSlug)`.
* `and` and `or` accept `matches`, so `pattern`, `type`, and `atLeastOneType` can follow them, like `has.length.lessThan(50).and.matches.pattern(/^[a-z]+$/)`.
* Matcher `matches.pattern(regex)`, also `must.match.pattern(regex)`, checks whether a string value matches a regular expression. Values that aren't strings fail, even with `not`, instead of being converted to strings. Patterns with `g` or `y` flags give the same result every time. Available when the ruleset's value type can be a string.
* Predicate `isOneOf(value, list)` checks whether a value is one of the listed values. Type guard for the listed values, so a list of literals narrows to their union.
* Schema init `transform` maps the verified fields to the output. Its return type is the schema's output type. Nested schemas use their own transform.
* `must.be` has every `is` matcher, and `a` and `an` have the same matchers, so `must.be.even()` and `is.a.int()` work. `and` and `or` accept `not` after their block, like `and.is.not.empty()`.
* `has.length` matchers `lessThanOrEqualTo`, `greaterThanOrEqualTo`, and `between`.
* Matchers `is.a.positiveInt()` and `is.a.negativeInt()`.
* Predicates `isPositiveInt`, `isNegativeInt`, `isEven`, `isOdd`, `isBetween`, `isDivisibleBy`, and `isPowerOf`, and comparisons `greaterThanOrEqualTo` and `lessThanOrEqualTo`.
* `typeNames` lists every built-in type name, and `TypeName` is its type. `isTypeName` checks a name, and `TypeSpec` is the type of a name with operators.
* Branded number type `PositiveInt`, nested between `UInt` and `PrimeInt`.
* `engines` in `package.json`: Node.js 22 or later.
* **Breaking:** Requires TypeScript 5.3 or later. Older versions can't read the type declarations, or infer enum and variant fields as wider types. CI type checks a consumer file with TypeScript 5.3 through the built package.
* Guides for schemas, rulesets, type names, checks, and migrating. The README is shorter and has an install section.
* Result types `Result`, `ResultOk`, `ResultFail`, and `ReportResult`, and helpers `resultOk`, `resultFail`, and `isResult`.
* `isUrl` checks whether a value is an absolute `http` or `https` URL, using the same rules as `verifyUrl`. Type guard for `string`.
* Branded number types `ComparableNumber`, `FiniteNumber`, `Int`, `UInt`, `PositiveInt`, `NegativeInt`, and `PrimeInt`. Each is assignable to the types it's nested in and to `number`.
* `is.NaN()` matcher checks whether a value is `NaN`. Other matchers exclude `NaN`, so this is the way to check for it on purpose.
* `verifyUrl` flag `schemes` sets the allowed URL schemes, e.g. `{schemes: ['https', 'myapp']}` to allow deep links. Letter case and a trailing `:` are ignored. URLs with schemes other than `http`, `https`, `ws`, `wss`, and `ftp` don't need a host, so `myapp:open` and `mailto:a@example.com` pass when their scheme is allowed. Flags type `VerifyUrlFlags` is exported.
* Schema init `strict` works. When `true`, input keys without a matching schema field fail verification with `unknown_field`.
* Schema field `defaultValue` is used in verified output when an optional field is absent from input. The default is verified against the field's types and rules.
* Custom type verifier functions can be registered in schema init with `custom.verifiers`.
* Verify flag `failOnEmptySchema` fails verification when the schema has no fields.
* Built-in types `iterable` and `time` verify values. They were listed as supported but always failed.
* `contains` rules check `Set` and `Map` values. `Map` elements are its values.
* `type`, `atLeastOneType`, and `havePropertyWithType` use the same type names as schema fields, including the `?` operator. Type names `array`, `object`, `function`, and `symbol` work in schema fields too.
* `is.type`, `atLeastOneType`, `haveProperty`, `havePropertyWithType`, `between`, `oneOf`, `noneOf`, and `allOf` failure messages include their arguments.
* Verifier result count `failTotal` has the number of failed matchers, whether forgiven by `maxFails` or not.
* Exported helpers `valueIsType`, `valueTypeSupported`, `isIpv4Addr`, and `isIpv6Addr`.
* HTML5 tags `a`, `abbr`, `address`, `datalist`, `dd`, `math`, `search`, and `slot`, and the HTML 4 tags `acronym`, `applet`, `big`, `center`, and `isindex`. The list already had other HTML 4 tags like `font`.

### Changed
* The package no longer includes source maps, which embedded the source and were over half its size. It's about 150 kB packed and 580 kB unpacked, half what it was. The JavaScript isn't minified and keeps names, so stack traces stay readable.
* **Breaking:** Schemas infer narrow built-in types as brands in verified output: `int` as `Int`, `uint` as `UInt`, `number` as `FiniteNumber`, and `url` as `Url`. Brands work anywhere a `number` or `string` does, but plain values aren't assignable to them. Input types are unchanged. `TypeNameTypes` has the branded types, and `TypeNameInputTypes` has the plain ones.
* **Breaking:** `isUrl` narrows to `Url`, a new branded string type.
* **Breaking:** Schema constructor throws when a field lists a type and a wider type that contains it, like `'string'` and `'phone'`, `'number'` and `'int'`, `'string'` and a string enum, `'object'` and a named schema, or `'array'` or `'iterable'` with array item types. Types are tried in order, so the wider type accepted every value without the narrower type's checks.
* **Breaking:** Verification is synchronous. `ruleset.verify`, `schema.verify`, and `isBetween` return their results instead of promises. Custom type verifiers must return a `Result` directly. Verifiers that return a promise fail with `custom_type_verifier_async:<name>`.
* **Breaking:** Schemas are created with `new Schema({name, fields})` instead of a subclass with data type parameters. `fields` is an object keyed by field name, with a type spec, a list of type specs, or `{types, defaultValue, rules}` for each field. Field `type` is removed.
* **Breaking:** `schema.verify(data, flags?)` takes the data itself and returns the output as a plain object. `verifyAndTransform`, `Map` output, and `transformOutput` are removed. Use `transform` to change the output.
* **Breaking:** Schema init `options: {strict}` is now `strict`, and `base` is now the optional `log`. `verify` no longer takes a logger.
* **Breaking:** Schema error codes no longer include `verify`, `init.data`, or `init.base` in their paths, so `schemas:User:verify|empty_schema_object` is now `schemas:User|empty_schema_object`.
* **Breaking:** `ruleset.verify` accepts any value and returns `ReportResult<T>`: when every rule passes, `data` is the value, typed as the ruleset's type. `report` has the verifier report that `data` used to have. `errorCode` is `rules_fail` when rules fail, `rules_error` when they error, or the exception's code when verification threw.
* **Breaking:** Renamed `between(left, value, right)` to `isBetween(value, min, max)`, with `value` first. Renamed `divisible` to `isDivisibleBy`, `empty` to `isEmpty`, `even` and `odd` to `isEven` and `isOdd`, `isIntNeg` and `negativeInteger` to `isNegativeInt`, and `isNumberFinite` to `isNumber`.
* **Breaking:** `isEven` and `isOdd` return `false` for non-integers. `odd(3.5)` returned `true`.
* **Breaking:** Renamed matchers `is.integer()` to `is.an.int()`, `is.negativeInteger()` to `is.a.negativeInt()`, and `ipv4addr` and `ipv6addr` to `ipv4Addr` and `ipv6Addr`. Removed `must.equal`. Use `must.be.equalTo`.
* **Breaking:** Schema fields and type rules use one list of type names, `typeNames`. Nested array specs like `int[][]` are not supported. They only worked in rules.
* **Breaking:** `@toreda/verify` exports only its public API. See Removed.
* **Breaking:** Failed matcher messages describe the matcher as written. They include `not`, so `is.not.lessThan(5)` reads `value (1) is not < 5` instead of `value (1) is < 5`. Matchers after `and` or `or` describe only their own part, so `is.greaterThan(0).and.is.lessThan(100)` reads `value (150) is < 100` instead of `value (150) is > is < 100`. Messages no longer include the `[N items]` path count, and `does.contain` reads `does contain` instead of `does contains`.
* **Breaking:** `isPowerOf(value, base)`, renamed from `powOf`, checks whether `value` is `base` raised to a whole number exponent, 0 or greater. Results no longer depend on rounding errors, so `isPowerOf(1000, 10)` and `isPowerOf(125, 5)` return `true`. `1` is a power of every base, negative bases work, and negative exponents don't count, so `isPowerOf(0.5, 2)` returns `false`. The second argument is renamed `base` from `exponent`.
* The published package only has `dist`, the README, the license, and the changelog. It included build, test, and editor config files and a test report.
* **Breaking:** Results are frozen plain objects instead of `Fate` objects from `@toreda/fate`. Read `ok` and `errorCode` as properties instead of calling `ok()`, `errorCode()`, or `success()`. Results can be read but not changed.
  * Checks, schemas, and custom type verifiers return `Result<T>`: `{ok: true, data: T, errorCode: ''}` or `{ok: false, data: null, errorCode}`. Checking `ok` narrows `data`.
  * Rulesets return `ReportResult<T>`, a `Result<T>` with `report`. See the ruleset results entry above.
  * Custom type verifiers return a `Result`, built with `resultOk` or `resultFail`.
  * `verifyStringId` returns `Result<string | null>`.
* **Breaking:** Type `url`, used by schema fields and `type('url')`, matches only absolute `http` and `https` URLs, using the same rules as `verifyUrl`. It matched any string the URL parser accepted, including `javascript:`, `mailto:`, and `ftp:` URLs and values with surrounding whitespace.
* **Breaking:** Number type guards narrow to branded number types instead of `number`: `isNumber`, `isBetween`, and `isDivisibleBy` to `FiniteNumber`, `isInt`, `isEven`, and `isOdd` to `Int`, `isUInt` to `UInt`, `isPositiveInt` to `PositiveInt`, `isNegativeInt` to `NegativeInt`, and `isPrimeInt` to `PrimeInt`. A `false` result no longer narrows a value typed `number` to `never`. Branded values work anywhere a `number` does.
* `isArray`, `isString`, `isIterable`, `isUInt`, `isPositiveInt`, and `isNegativeInt` are type guards, so callers don't need casts after them.
* **Breaking:** `contains.oneOf`, `allOf`, and `noneOf` treat a list containing `NaN` as an invalid argument, so the rule always fails, even with `not`, and its message ends with `(invalid arguments)`. `NaN` elements never match, and `noneOf` fails when the value contains a `NaN` element. Use `is.NaN()` to check for `NaN`.
* **Breaking:** `equalTo` and the `equalTo` matchers return `false` when either value is `NaN`, including `equalTo(NaN, NaN)`. Arrays with `NaN` items are never equal.
* **Breaking:** `isNumber` returns `false` for `NaN`, `Infinity`, and `-Infinity`. `number` means a usable number, which calculations can safely use. It is now a type guard for `number`. Type `number` doesn't match them either.
* **Breaking:** `isPositiveInt` and `is.a.positiveInt()` replace `isIntPos`, `positiveInteger`, and `is.positiveInteger()`. They return `false` for `0`, because positive integers are greater than `0`. `isIntPos` returned `true` for `0`. Use `isUInt` or `is.a.uint()` to accept `0`.
* **Breaking:** Removed type names `BigInt`, `float`, `double`, `dbl`, `datetime`, `json`, `serialized`, and `none`. Use `bigint` and `number`. `datetime`, `json`, `serialized`, and `none` failed for every value. Schemas with these types throw when created.
* **Breaking:** `ok` on ruleset results is `true` only when the outcome is `pass`. It was `true` whenever verification finished without an exception, even when rules failed, so `if (result.ok())` accepted invalid values.
* **Breaking:** `verifyUrl` checks that the value is an absolute URL using an allowed scheme. It only checked the length of the string, so values like `'not a url'` and `'javascript:alert(1)'` passed. Only `http` and `https` are allowed by default. Values are trimmed unless flag `notrim` is `true`. Values with whitespace, control characters, or backslashes fail, and so do `http`, `https`, `ws`, `wss`, `ftp`, and `file` URLs without exactly `//` after the scheme, like `https:example.com` and `https:///example.com`. Schemes that aren't allowed fail with `unsupported_value`.
* `verifyUrl` default max length is 2048 characters instead of 100.
* **Breaking:** Schema array types are enforced. Fields with type `type[]` only accept arrays and fields with type `type` no longer accept arrays. Array items match array types only, so `null` items need `null[]`.
* **Breaking:** Schema constructor throws when a field name is empty, a field has no types or an unsupported type, or a custom type is invalid.
* **Breaking:** Schema data objects must be plain objects or class instances. Built-in object types like `Date` and `Map` are rejected.
* **Breaking:** Schema `strict` defaults to `true`, so input keys without a matching field fail with `unknown_field`. It previously defaulted to `true` but had no effect, so unknown keys were ignored. Set `strict: false` to ignore them and leave them out of the output.
* Empty schemas fail with `empty_schema_object` only when flag `failOnEmptySchema` is set. Flag `failOnEmptyInputObject` no longer triggers it.
* Verify flags `failOnEmptyInputObject` and `failOnEmptySchema` also apply to child schemas.
* Schema rules are not applied to `null` values accepted by a field's types.
* `custom.verifiers` in schema init is a record of verifier functions keyed by type name. It was a single function and was never used.
* **Breaking:** Custom type names must be unique across schemas and verifiers. Names that are empty, match a built-in type, or end with a type operator (`?` or `[]`) are rejected, and the schema constructor throws.
* **Breaking:** `contains` rules check the elements of an array, `Set`, or `Map`. They compared the whole value, so `contains.oneOf(['a', 'b'])` passed for `'a'` and `contains.atLeast(2)` passed for `5`. Other values now fail, even with `not`. To check whether a value is one of several values, use `is.equalTo('a').or.is.equalTo('b')`.
* **Breaking:** `or` passes when the matchers before it or the matchers after it pass. It acted like `and`. `and` is evaluated first, so `a.or.b.and.c` is `a || (b && c)`.
* **Breaking:** `type('type[]')` checks every array item. It failed for every non-empty array. `atLeastOneType(['type[]'])` also checks the items, instead of accepting any array.
* **Breaking:** `type` and `atLeastOneType` follow schema type rules: `number` doesn't match `NaN` or infinite numbers and `object` doesn't match `null` or arrays. `type` fails for unsupported type names, even with `not`. `atLeastOneType` ignores unsupported names, except with `not`, where they make it fail.
* **Breaking:** `haveProperty` passes for properties whose value is `undefined`, and fails for members every object has, like `toString`, unless the object defines its own. `havePropertyWithType` accepts all type names supported by `type`. It only worked for `string`.
* **Breaking:** `ipv4Addr` rejects numbers above 255, numbers with leading zeros, and non-numeric parts like `a.b.c.d` and `1x.2.3.4`. `ipv6Addr` rejects values like `hello` and `1.2.3.4`, and accepts addresses ending with an IPv4 address like `::ffff:192.168.1.1`.
* **Breaking:** `isHtml5Tag` returns `false` when the name has surrounding whitespace, like `' div '`.
* **Breaking:** `Html5Tag` type value `basefront` is renamed `basefont`.
* **Breaking:** `maxFails` limits the failed matchers across the whole ruleset. Each level forgave up to `maxFails` failed items, and a statement or rule that failed counted as 1 fail for its parent. So with `maxFails: 1`, a statement with 3 failed matchers passed.
* **Breaking:** `equalTo` returns `true` for `undefined` and `undefined`, and for the same object, function, or symbol on both sides. Nested arrays are compared by their items, so `[[1]]` equals `[[1]]`. Different objects like `{}` and `{}` are still not equal.
* **Breaking:** `isIterable` returns `true` for strings, including `''`. The `iterable` type in schemas and in `type` and `atLeastOneType` rules accepts strings.
* **Breaking:** `isBetween` accepts `Infinity` and `-Infinity` as limits, so `isBetween(5, -Infinity, Infinity)` is `true`. `NaN` limits are invalid.
* **Breaking:** Matchers called with arguments they can't use fail, even with `not`. For example `is.not.divisibleBy(0)`, `is.not.greaterThan(NaN)`, `is.not.between(NaN, 10)`, and `has.length.equalTo('3')`. Their failure messages end with `(invalid arguments)`.
* **Breaking:** `greaterThanOrEqualTo` and `lessThanOrEqualTo` only pass for numbers. Equal non-numbers like `'a'` passed. The value must be finite, so `Infinity >= Infinity` fails, the same as `greaterThan`.
* `lessThan`, `greaterThan`, `lessThanOrEqualTo`, and `greaterThanOrEqualTo` accept `Infinity` and `-Infinity` as the limit. `lessThan(5, Infinity)` was `false`.
* Failed matcher messages name matchers as they're written, including `a` and `an`: `value (1.5) is an int`, `value (3) is even`, and `value (0) is a positiveInt`. They used names like `isInt()`, `%2===0`, `posInt()`, and `isArray`, and some ended with `not_printable`.
* Values and arguments longer than 256 characters are shortened in failed matcher messages. A 5 MB string produced a 5 MB message.
* `ruleset.value()` returns a `Rule`. Each use of `is`, `must`, `has`, `contains`, `does`, or `matches` adds a new statement to it.

### Removed
* **Breaking:** Exports of internal classes and helpers: the block and matcher classes (their types are still exported), matcher factories (`matcherMk*`), `MatcherCallable`, `Statement`, `Tracer` and its types, error helpers like `errorMkCode`, `Codes`, `CodeDefaults`, `pctLabel` and its types, `verify`, `verifyCheck`, `verifierCheckReport`, `verifierCountsPct`, `verifierResult`, `verifierLabel`, `collectionItems`, `collectionSize`, `isCollection`, `hasProperty`, `isPropertyKey`, `isNumberComparable`, `isIpv4Quads`, `isSchemaDataObject`, `matchesType`, `matchesAnyType`, `typeValue`, `typeNullValue`, `builtinTypes`, `schemaFieldTypes`, `schemaFieldValueType`, `verifySchemaFieldContent`, `valueTypeLabel`, `SchemaConfig`, `SchemaField`, `CustomTypes`, `schemaError`, the transform helpers, `schemaVerifiedMk`, `isSchemaVerified`, `reportResult`, and types like `SchemaData` and `SchemaFieldData`.
* **Breaking:** Functions `positiveInteger`, `negativeInteger`, `isIntPos`, and `isIntNeg`. Use `isPositiveInt` and `isNegativeInt`.

### Fixed
* **Breaking:** Type name `time` matches `Time` values from `@toreda/time`, which are functions, and checks that they have `Time` methods. It matched any object with `type` set to `'Time'`, so it rejected every real `Time` and accepted `{"type": "Time"}` from untrusted JSON. `function` and `time` can't be listed in the same field, and `object` and `time` can. `TimeLike` declares the call signature and the methods that are checked.
* `isArrayNotEmpty` returns `false` for values that aren't arrays. It returned `true` for strings, numbers, and other values that weren't empty.
* `verifyStringId` fails with `bad_arg_format` instead of `missing` when the `id` argument is not a string.
* Optional type operator `?` now makes a field optional. `type[]?` is parsed as an optional array.
* `schema.verify` returns a failed result instead of throwing when called without data.
* Schema fields named after inherited object members like `toString` no longer read the inherited member as the field value.
* Schemas no longer log an error for each type in a field's types that doesn't match when another type does.
* Field errors for values matching a child schema type now report the error from inside the child schema.
* Creating a schema field no longer changes the `types` array passed in by the caller.
* Custom type schemas that throw during verification fail with `exception` instead of rejecting.
* `Map` values of `iterable` fields are kept as-is in output instead of being converted to objects.
* Verified fields named `__proto__` are set as a property of the output instead of replacing its prototype.
* Custom type verifiers that fail without an error code fail with `custom_type_verifier_failed`. Verifiers that don't return a `Result` fail with `custom_type_verifier_bad_result`.
* Rules no longer pass when a matcher rejects a symbol value. Exceptions thrown while running a rule's matchers always count as errors.
* Failed matcher messages only include the matcher's own arguments. Chained matchers included arguments from the whole chain.
* Failed matcher messages show `null` values as `null` instead of `undefined`.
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
* `isEmpty` returns `false` for `Map` and `Set` values with items, dates, other built-in objects, and bigints. It returns `true` for empty maps, sets, and binary data.
* `equalTo` compares bigints.
* `isIterable` returns `false` for numbers, booleans, symbols, and bigints without throwing and logging an error internally.
* `oneOf`, `noneOf`, and `allOf` check each element once instead of scanning the list, so long lists are much faster.
* Verifying rules is 2 to 10 times faster. `and` / `or` / `not` blocks are created when first used.

### Dependencies
* The package has no dependencies or peer dependencies. Projects that installed any of the packages below only for `@toreda/verify` can remove them.
* Removed peer dependencies `@toreda/fate`, `@toreda/strong-types`, `@toreda/time`, and `big.js`. Results are plain objects instead of `Fate` objects, nothing imports `@toreda/strong-types` or `big.js`, and the `time` type checks `Time` objects by shape.
* Removed dependency `@toreda/shared-types`. The types it provided are included in the published type declarations.
* Published type declarations no longer import `@toreda/types`. It wasn't a dependency, so consumers got `Cannot find module '@toreda/types'` errors or `any` types.
* Updated TypeScript to v6 and `@toreda/eslint-config` to v4. These are development dependencies.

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

[Unreleased]: https://github.com/toreda/verify/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/toreda/verify/compare/v0.13.0...v1.0.0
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
