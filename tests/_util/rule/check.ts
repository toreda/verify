import {Ruleset} from '../../../src/ruleset';
import {type VerifierFlags} from '../../../src/verifier/flags';
import {type VerifierResult} from '../../../src/verifier/result';

/**
 * Builds a rule from a `ruleset.value()` object.
 */
export type RuleBuild = (value: any) => any;

/**
 * Verify input with a ruleset holding one rule.
 */
export async function ruleCheck(
	build: RuleBuild,
	input: unknown,
	flags?: VerifierFlags
): Promise<VerifierResult | null | undefined> {
	const ruleset = new Ruleset<any>();
	ruleset.add(build(ruleset.value()));
	const result = await ruleset.verify(input, flags);

	return result.data;
}

/**
 * Verify input with a ruleset holding one rule and get the outcome.
 */
export async function ruleOutcome(
	build: RuleBuild,
	input: unknown,
	flags?: VerifierFlags
): Promise<string | undefined> {
	return (await ruleCheck(build, input, flags))?.outcome;
}
