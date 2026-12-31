import {Block} from './block';
import {MatcherCallable} from './matcher/callable';
import {type MatcherParamId} from './matcher/param/id';
import {type Verifier} from './verifier';
import {type VerifierResult, verifierResult} from './verifier/result';
import {verifyCheck} from './verify';
import {type VerifierCheck, type VerifierCheckable, verifierCheckReport} from './verifier/check';
import {type MatcherData} from './matcher/data';
import {errorMkCode} from './error/mk/code';
import {verifierCountsPct} from './verifier/counts';
import {type VerifierFlags} from './verifier/flags';
import {type Result, type ReportResult, resultOk, resultFail} from './result';

/**
 * Holds matcher predicates that perform custom validation code.
 * Matchers joined by `and` must all pass. When matchers are joined by `or`, at least one
 * side must pass. `and` is evaluated before `or`, so `a.or.b.and.c` is `a || (b && c)`.
 *
 * @category Rule Blocks
 */
export class Statement<InputT = unknown> implements Verifier, VerifierCheckable<InputT> {
	private nextMatcherId: number;
	public readonly blocks: Block<Statement<InputT>>[];
	public readonly matchers: MatcherCallable<InputT>[];
	public readonly matcherParams: Map<MatcherParamId, unknown>;
	public readonly id: string[];

	constructor() {
		this.id = [];
		this.blocks = [];
		this.matchers = [];
		this.nextMatcherId = 0;
		this.matcherParams = new Map<MatcherParamId, unknown>();
	}

	/**
	 * Get statement's next available matcher position ID and
	 * the current position ID.
	 */
	public nextMatcherSlotId(): number {
		return this.nextMatcherId++;
	}

	/**
	 * Add matcher to statement that's verifyd everytime statement.verify is
	 * invoked. Does not check for duplicates. Returns a result that is `ok` when the matcher was
	 * added, otherwise has an `errorCode` saying why it wasn't.
	 * @param data		Matcher data to add
	 */
	public addMatcher(data: MatcherData<InputT>): Result<true> {
		if (!data) {
			return resultFail(errorMkCode('missing_argument', 'statement', 'arg:data'));
		}

		if (data.name === undefined || data.name === null) {
			return resultFail(errorMkCode('missing_property', 'statement', 'arg:data.name'));
		}

		if (!data.fn) {
			return resultFail(errorMkCode('missing_argument', 'statement', 'arg:data.fn'));
		}

		if (typeof data.name !== 'string') {
			return resultFail(errorMkCode('nonstring_property', 'statement', 'arg:data.name'));
		}

		if (typeof data.fn !== 'function') {
			return resultFail(errorMkCode('nonfunction_property', 'statement', 'arg:data.fn'));
		}

		this.matchers.push(new MatcherCallable<InputT>(this.nextMatcherSlotId(), data));

		return resultOk(true);
	}

	/**
	 * Test value against statement matchers.
	 * @param value		Value to be tested by statement.
	 */
	public async verify(value: InputT | null, flags?: VerifierFlags): Promise<ReportResult<VerifierResult>> {
		return verifierCheckReport(await this.check(value, flags));
	}

	/**
	 * @internal
	 */
	public canCheck(): boolean {
		return this.verify === Statement.prototype.verify;
	}

	/**
	 * Same as `verify`, but returns the result without creating a result object.
	 * @internal
	 */
	public async check(value?: InputT | null, flags?: VerifierFlags): Promise<VerifierCheck> {
		const groups = this.matcherGroups();
		const checks: VerifierCheck[] = [];
		let forgiven: VerifierCheck | null = null;

		for (const group of groups) {
			const check = await verifyCheck<InputT, MatcherCallable<InputT>>({
				name: 'matchers',
				collection: group,
				value: value as InputT | null,
				flags: flags
			});

			if (groups.length === 1) {
				return check;
			}

			checks.push(check);

			if (check.errorCode || check.result.outcome === 'error') {
				break;
			}

			if (check.result.outcome === 'pass') {
				const forgivenFails = check.result.summary.counts.forgivenFails;
				if (forgivenFails === 0) {
					return check;
				}

				// Only passed because of `maxFails`. Another group may pass with fewer fails.
				if (!forgiven || forgivenFails < forgiven.result.summary.counts.forgivenFails) {
					forgiven = check;
				}
			}
		}

		const last = checks[checks.length - 1];
		if (forgiven && !last.errorCode && last.result.outcome !== 'error') {
			return forgiven;
		}

		return this.mergeChecks(checks);
	}

	/**
	 * Split matchers into groups at each `or`. Statement passes when any group passes.
	 */
	private matcherGroups(): MatcherCallable<InputT>[][] {
		if (!this.matchers.some((matcher) => matcher.flags.op === 'or')) {
			return [this.matchers];
		}

		const groups: MatcherCallable<InputT>[][] = [[]];
		for (const matcher of this.matchers) {
			if (matcher.flags.op === 'or' && groups[groups.length - 1].length > 0) {
				groups.push([]);
			}
			groups[groups.length - 1].push(matcher);
		}

		return groups;
	}

	/**
	 * Combine results from matcher groups when none of them passed. Outcome is the last
	 * group's because groups after an error are not checked. `failTotal` is the fewest fails
	 * of any group, because only one group needs to pass.
	 */
	private mergeChecks(checks: VerifierCheck[]): VerifierCheck {
		const last = checks[checks.length - 1];
		const merged = verifierResult<InputT>({name: 'matchers'});
		const counts = merged.summary.counts;

		for (const {result} of checks) {
			merged.results.push(...result.results);
			merged.failedMatchers.push(...result.failedMatchers);
			counts.error += result.summary.counts.error;
			counts.fail += result.summary.counts.fail;
			counts.pass += result.summary.counts.pass;
			counts.skip += result.summary.counts.skip;
			counts.forgivenFails += result.summary.counts.forgivenFails;
			counts.total += result.summary.counts.total;
		}

		counts.failTotal = Math.min(...checks.map(({result}) => result.summary.counts.failTotal));

		counts.maxErrors = last.result.summary.counts.maxErrors;
		counts.maxFails = last.result.summary.counts.maxFails;
		verifierCountsPct(counts);
		merged.outcome = last.result.outcome;

		return {result: merged, errorCode: last.errorCode};
	}

	/**
	 * Reset properties to their initial states. Used in serverless
	 * environments where variables are affected by caching, and
	 * in optizing unit tests.
	 */
	public reset(): void {
		this.nextMatcherId = 0;
		this.matchers.length = 0;
		this.matcherParams.clear();
		this.blocks.length = 0;
	}
}
