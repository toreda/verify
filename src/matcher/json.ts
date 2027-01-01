import {type JsonSchema} from '../schema/json';
import {type Tracer} from '../tracer';

/**
 * JSON types a value can have, as JSON Schema's `type` keyword names them. Rules are described
 * for one type at a time, because a matcher can accept some types and reject all of another.
 *
 * @internal
 */
export type JsonValueType = 'string' | 'number' | 'integer' | 'boolean' | 'null' | 'array' | 'object';

/**
 * JSON Schema or a boolean schema: `true` accepts any value and `false` accepts none.
 *
 * @internal
 */
export type JsonRule = JsonSchema | boolean;

/**
 * What a matcher accepts among values of one JSON type, from its `json` hook.
 *
 * @internal
 */
export interface MatcherJson {
	/** Accepts every value of the type that passes the matcher. May accept more when `exact` is `false`. */
	schema: JsonRule;
	/**
	 * `true` when `schema` accepts exactly the values that pass. Only an exact schema can describe
	 * the matcher under `not`: the opposite of a looser schema is a stricter one.
	 */
	exact: boolean;
	/** Values that fail, for `not`, when clearer than `{not: schema}`. Only used when `exact`. */
	not?: JsonRule;
	/** Values of the type fail even with `not`, like a number for `contains`. */
	unsupported?: boolean;
}

/**
 * Describes what a matcher accepts among values of `type`. `null` when it can't be described,
 * like a `satisfy` predicate.
 *
 * @internal
 */
export type MatcherJsonHook = (type: JsonValueType) => MatcherJson | null;

/** Keywords where the larger value is the stricter one. */
const LOWER_BOUNDS = new Set(['minimum', 'exclusiveMinimum', 'minLength', 'minItems', 'minProperties']);
/** Keywords where the smaller value is the stricter one. */
const UPPER_BOUNDS = new Set(['maximum', 'exclusiveMaximum', 'maxLength', 'maxItems', 'maxProperties']);

/** Matches nothing, as a schema object. */
export const JSON_NONE: JsonSchema = {not: {}};

/**
 * Schema object for `rule`: `{}` for `true` and `{not: {}}` for `false`.
 */
export function jsonRuleSchema(rule: JsonRule): JsonSchema {
	if (rule === true) {
		return {};
	}

	return rule === false ? {...JSON_NONE} : rule;
}

/** The narrower of two `type` keywords, when one contains the other: every integer is a number. */
function jsonTypeMerge(a: unknown, b: unknown): unknown {
	if (a === b) {
		return a;
	}

	if ((a === 'number' && b === 'integer') || (a === 'integer' && b === 'number')) {
		return 'integer';
	}

	return null;
}

function jsonEqual(a: unknown, b: unknown): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Values that match every rule in `rules`. Keywords are merged into one object where they can
 * be, like two `minimum`s into the larger, and the rest go in `allOf`.
 */
export function jsonAll(rules: readonly JsonRule[]): JsonRule {
	if (rules.some((rule) => rule === false)) {
		return false;
	}

	const merged: JsonSchema = {};
	const rest: JsonSchema[] = [];

	for (const rule of rules) {
		if (typeof rule === 'boolean') {
			continue;
		}

		const fits = Object.keys(rule).every(
			(key) =>
				!Object.hasOwn(merged, key) ||
				LOWER_BOUNDS.has(key) ||
				UPPER_BOUNDS.has(key) ||
				key === 'required' ||
				(key === 'type' && jsonTypeMerge(merged.type, rule.type) !== null) ||
				jsonEqual(merged[key], rule[key])
		);

		if (!fits) {
			rest.push(rule);
			continue;
		}

		for (const [key, value] of Object.entries(rule)) {
			const current = merged[key];
			if (!Object.hasOwn(merged, key)) {
				merged[key] = value;
			} else if (LOWER_BOUNDS.has(key)) {
				merged[key] = Math.max(current as number, value as number);
			} else if (UPPER_BOUNDS.has(key)) {
				merged[key] = Math.min(current as number, value as number);
			} else if (key === 'type') {
				merged[key] = jsonTypeMerge(current, value);
			} else if (key === 'required') {
				merged[key] = [...new Set([...(current as string[]), ...(value as string[])])];
			}
		}
	}

	if (rest.length === 0) {
		return Object.keys(merged).length === 0 ? true : merged;
	}

	if (Object.keys(merged).length === 0) {
		return rest.length === 1 ? rest[0] : {allOf: rest};
	}

	return Object.hasOwn(merged, 'allOf') ? {allOf: [merged, ...rest]} : {...merged, allOf: rest};
}

/**
 * Values that match any rule in `rules`.
 */
export function jsonAny(rules: readonly JsonRule[]): JsonRule {
	if (rules.some((rule) => rule === true)) {
		return true;
	}

	const options = rules.filter((rule): rule is JsonSchema => rule !== false);
	if (options.length === 0) {
		return false;
	}

	return options.length === 1 ? options[0] : {anyOf: options};
}

/**
 * Values that don't match `rule`.
 */
export function jsonNot(rule: JsonRule): JsonRule {
	if (typeof rule === 'boolean') {
		return !rule;
	}

	return {not: rule};
}

/**
 * Numbers a comparison accepts. Bounds that aren't set are open.
 */
export interface JsonInterval {
	min?: number;
	minExclusive?: boolean;
	max?: number;
	maxExclusive?: boolean;
}

/**
 * `interval` without infinite bounds, which JSON can't hold: `lessThan(Infinity)` has no upper
 * bound. `null` when no finite number is in it, like `greaterThan(Infinity)`.
 */
function jsonIntervalFinite(interval: JsonInterval): JsonInterval | null {
	const result: JsonInterval = {};

	if (interval.min !== undefined && interval.min !== -Infinity) {
		if (interval.min === Infinity) {
			return null;
		}

		result.min = interval.min;
		result.minExclusive = interval.minExclusive === true;
	}

	if (interval.max !== undefined && interval.max !== Infinity) {
		if (interval.max === -Infinity) {
			return null;
		}

		result.max = interval.max;
		result.maxExclusive = interval.maxExclusive === true;
	}

	return result;
}

/** Numbers outside `interval`: none, one, or two intervals. */
function jsonIntervalOutside(interval: JsonInterval): JsonInterval[] {
	const outside: JsonInterval[] = [];

	if (interval.min !== undefined) {
		outside.push({max: interval.min, maxExclusive: interval.minExclusive !== true});
	}

	if (interval.max !== undefined) {
		outside.push({min: interval.max, minExclusive: interval.maxExclusive !== true});
	}

	return outside;
}

/** Keywords for numbers in `interval`. */
function jsonNumberKeywords(interval: JsonInterval): JsonSchema | true {
	const result: JsonSchema = {};

	if (interval.min !== undefined) {
		result[interval.minExclusive ? 'exclusiveMinimum' : 'minimum'] = interval.min;
	}

	if (interval.max !== undefined) {
		result[interval.maxExclusive ? 'exclusiveMaximum' : 'maximum'] = interval.max;
	}

	// One value is clearer as `const`.
	if (result.minimum !== undefined && result.minimum === result.maximum) {
		return {const: result.minimum};
	}

	return Object.keys(result).length === 0 ? true : result;
}

/**
 * Keywords for lengths in `interval`, like `minLength` for `kind` `Length`. Lengths are whole
 * numbers, so bounds are rounded to the lengths they allow: a length greater than 2.5 is at least 3.
 */
function jsonLengthKeywords(interval: JsonInterval, kind: 'Length' | 'Items'): JsonRule {
	let low = 0;
	if (interval.min !== undefined) {
		low = interval.minExclusive ? Math.floor(interval.min) + 1 : Math.ceil(interval.min);
	}

	let high = Infinity;
	if (interval.max !== undefined) {
		high = interval.maxExclusive ? Math.ceil(interval.max) - 1 : Math.floor(interval.max);
	}

	if (high < Math.max(low, 0)) {
		return false;
	}

	const result: JsonSchema = {};
	if (low > 0) {
		result[`min${kind}`] = low;
	}

	if (high !== Infinity) {
		result[`max${kind}`] = high;
	}

	return Object.keys(result).length === 0 ? true : result;
}

/**
 * What a comparison accepts among values of `type`, like `greaterThan(5)` with `interval`
 * `{min: 5, minExclusive: true}`. Comparisons check a finite number, or with `has.length`, the
 * value's `length` property. Other values fail, and pass with `not`.
 * @param tracer		Matcher's tracer, which names the property checked, if any.
 */
export function matcherJsonInterval(
	tracer: Tracer,
	interval: JsonInterval,
	type: JsonValueType
): MatcherJson | null {
	const target = tracer.targetPropName;
	if (target !== '' && target !== 'length') {
		return null;
	}

	const finite = jsonIntervalFinite(interval);
	if (finite === null) {
		// No finite number passes, like `greaterThan(Infinity)`. Other values fail too.
		return {schema: false, exact: true};
	}

	interval = finite;

	if (target === '') {
		if (type !== 'number' && type !== 'integer') {
			return {schema: false, exact: true};
		}

		return {
			schema: jsonNumberKeywords(interval),
			not: jsonAny(jsonIntervalOutside(interval).map(jsonNumberKeywords)),
			exact: true
		};
	}

	if (type === 'string' || type === 'array') {
		const kind = type === 'string' ? 'Length' : 'Items';

		return {
			schema: jsonLengthKeywords(interval, kind),
			not: jsonAny(jsonIntervalOutside(interval).map((part) => jsonLengthKeywords(part, kind))),
			exact: true
		};
	}

	// An object passes when it has a `length` key with a number that passes.
	if (type === 'object') {
		const length = jsonNumberKeywords(interval);
		return {
			schema: {
				required: ['length'],
				properties: {length: length === true ? {type: 'number'} : {type: 'number', ...length}}
			},
			exact: true
		};
	}

	// Numbers, booleans, and null have no `length`.
	return {schema: false, exact: true};
}

/**
 * What a collection size matcher like `contains.atLeast(2)` accepts among values of `type`.
 * Only arrays are collections in JSON. Other values fail, even with `not`.
 */
export function matcherJsonSize(interval: JsonInterval, type: JsonValueType): MatcherJson {
	if (type !== 'array') {
		return {schema: false, exact: true, unsupported: true};
	}

	const finite = jsonIntervalFinite(interval);
	if (finite === null) {
		return {schema: false, exact: true};
	}

	return {
		schema: jsonLengthKeywords(finite, 'Items'),
		not: jsonAny(jsonIntervalOutside(finite).map((part) => jsonLengthKeywords(part, 'Items'))),
		exact: true
	};
}

/**
 * What a string format matcher like `email` accepts among values of `type`. JSON Schema
 * validators each check formats their own way, so the schema isn't exact. Values that aren't
 * strings fail.
 */
export function matcherJsonFormat(format: string, type: JsonValueType): MatcherJson {
	return type === 'string'
		? {schema: {type: 'string', format: format}, exact: false}
		: {schema: false, exact: true};
}

/**
 * `true` when `value` has a JSON form that `===` can match in parsed input: a string, finite
 * number, boolean, or null. Objects only equal themselves, so parsed input never equals one.
 */
export function isJsonPrimitive(value: unknown): value is string | number | boolean | null {
	return (
		value === null ||
		typeof value === 'string' ||
		typeof value === 'boolean' ||
		(typeof value === 'number' && Number.isFinite(value))
	);
}

/** JSON type of a JSON primitive. Integers are also `number`. */
export function jsonPrimitiveType(value: string | number | boolean | null): JsonValueType {
	if (value === null) {
		return 'null';
	}

	return typeof value as 'string' | 'number' | 'boolean';
}

/**
 * `true` when a value of JSON type `type` can be `value`.
 */
export function jsonTypeCanBe(type: JsonValueType, value: string | number | boolean | null): boolean {
	const valueType = jsonPrimitiveType(value);
	if (valueType === 'number') {
		return type === 'number' || (type === 'integer' && Number.isInteger(value));
	}

	return valueType === type;
}
