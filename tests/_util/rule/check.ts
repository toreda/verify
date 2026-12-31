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
export function ruleCheck(build: RuleBuild, input: unknown, flags?: VerifierFlags): VerifierResult {
	const ruleset = new Ruleset<any>();
	ruleset.add(build(ruleset.value()));
	const result = ruleset.verify(input, flags);

	return result.report;
}

/**
 * Verify input with a ruleset holding one rule and get the outcome.
 */
export function ruleOutcome(build: RuleBuild, input: unknown, flags?: VerifierFlags): string {
	return ruleCheck(build, input, flags).outcome;
}
