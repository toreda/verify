import {type JsonRule, type JsonValueType, jsonAll, jsonAny} from '../matcher/json';
import {type Rule} from '../rule';
import {type Ruleset} from './class';

/**
 * JSON Schema for what a ruleset accepts among values of one JSON type.
 */
export interface RulesetJson {
	/**
	 * Accepts every value of the type that passes the ruleset, and may accept more. `false` when
	 * no value of the type passes.
	 */
	schema: JsonRule;
	/**
	 * Names of the matchers that couldn't be described, like `satisfy`. The schema accepts any
	 * value in their place.
	 */
	missing: string[];
}

/**
 * Describe what `ruleset` accepts among values of JSON type `type`. A ruleset passes when all
 * its rules pass, a rule when all its statements pass, and a statement when any group of
 * matchers joined by `and` passes. Rules are checked with `maxFails` 0, as schemas check them.
 * @internal
 */
export function rulesetJson(ruleset: Ruleset<unknown>, type: JsonValueType): RulesetJson {
	const missing: string[] = [];
	const rules: Rule<unknown>[] = ruleset.base ? [ruleset.base, ...ruleset.rules] : [...ruleset.rules];

	const schema = jsonAll(
		rules.flatMap((rule) =>
			rule.statements.map((statement) =>
				jsonAny(
					statement.matcherGroups().map((group) =>
						jsonAll(
							group.map((matcher) => {
								const json = matcher.jsonSchemaFor(type);
								if (!json.described) {
									missing.push(matcher.name);
								}

								return json.schema;
							})
						)
					)
				)
			)
		)
	);

	return {schema: schema, missing: [...new Set(missing)]};
}
