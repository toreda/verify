/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2027 Toreda, Inc.
 *
 *	Permission is hereby granted, free of charge, to any person obtaining a copy
 *	of this software and associated documentation files (the "Software"), to deal
 *	in the Software without restriction, including without limitation the rights
 *	to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *	copies of the Software, and to permit persons to whom the Software is
 *	furnished to do so, subject to the following conditions:

 * 	The above copyright notice and this permission notice shall be included in all
 * 	copies or substantial portions of the Software.
 *
 * 	THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *	IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *	FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * 	AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *	LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *	OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * 	SOFTWARE.
 *
 */

import {Fate} from '@toreda/fate';
import {verifierCheckFate, type VerifierCheck, type VerifierCheckable} from './verifier/check';
import {verifierCountsPct} from './verifier/counts';
import {type VerifierFlags} from './verifier/flags';
import {type VerifierParams} from './verifier/params';
import {verifierResult, type VerifierResult} from './verifier/result';
import {type Verifier} from './verifier';
import {numberValue} from '@toreda/strong-types';
import Defaults from './defaults';

/**
 * Verify an unordered collection, then return a summary.
 *
 * @param params
 *
 * @category Verifiers
 */
export async function verify<InputT, CollectionT extends Verifier<InputT>>(
	params: VerifierParams<InputT, CollectionT>
): Promise<Fate<VerifierResult>> {
	return verifierCheckFate(await verifyCheck<InputT, CollectionT>(params));
}

/**
 * Get an item's result, without creating a `Fate` when the item supports it.
 */
async function itemCheck<InputT>(
	item: Verifier<InputT> & Partial<VerifierCheckable<InputT>>,
	value: InputT | null,
	flags?: VerifierFlags
): Promise<{ok: boolean; result?: VerifierResult | null}> {
	if (item.check && item.canCheck?.()) {
		const check = await item.check(value, flags);
		return {ok: !check.errorCode, result: check.result};
	}

	const fate = await item.verify(value, flags);
	return {ok: fate.ok(), result: fate.data};
}

/**
 * Failed matchers counted in an item's result, whether forgiven or not.
 */
function itemFailTotal(result?: VerifierResult | null): number {
	const counts = result?.summary?.counts;

	return Math.max(numberValue(counts?.failTotal, 0), numberValue(counts?.forgivenFails, 0));
}

/**
 * Failed matchers counted for an item which failed. Matchers, and custom verifiers which
 * don't set `failTotal`, add 1.
 */
function itemFailTotalWhenFailed(result?: VerifierResult | null): number {
	return Math.max(itemFailTotal(result), 1);
}

/**
 * Same as `verify`, but returns the result without a `Fate`.
 *
 * @param params
 *
 * @category Verifiers
 */
export async function verifyCheck<InputT, CollectionT extends Verifier<InputT>>(
	params: VerifierParams<InputT, CollectionT>
): Promise<VerifierCheck> {
	const ctx = verifierResult<InputT>({
		name: params.name
	});

	let errorCode = '';

	try {
		ctx.summary.counts.total = params.collection.length;

		// Verify all items regardless of outcome returned by preceding items.
		// Caller determines how results will be handled based on outcome
		// counts (`pass`, `fail`, `error`, `skip`).
		for (const item of params.collection) {
			const subResult = await itemCheck<InputT>(item, params.value, params.flags);

			// Error
			if (!subResult.ok) {
				const subCtx = subResult.result;
				// Sub-verifiers that throw can report 0 errors. Always count at least 1, otherwise
				// the exception is lost and the outcome could be `pass`.
				ctx.summary.counts.error += Math.max(numberValue(subCtx?.summary.counts.error, 1), 1);
				ctx.summary.counts.forgivenFails += numberValue(subCtx?.summary.counts.forgivenFails, 0);
				ctx.summary.counts.failTotal += itemFailTotal(subCtx);

				if (Array.isArray(subCtx?.failedMatchers)) {
					ctx.failedMatchers.push(...subCtx.failedMatchers);
				}
				continue;
			}

			if (subResult.result) {
				ctx.results.push(subResult.result);

				// Bubble up fails forgiven by sub-verifier maxFails thresholds, along with
				// the matchers that failed, regardless of the sub-verifier's outcome. A
				// forgiven fail changes the outcome, but is never silently dropped from stats.
				ctx.summary.counts.forgivenFails += numberValue(
					subResult.result.summary.counts.forgivenFails,
					0
				);
				if (Array.isArray(subResult.result.failedMatchers)) {
					ctx.failedMatchers.push(...subResult.result.failedMatchers);
				}
			}

			switch (subResult.result?.outcome) {
				case 'pass':
					ctx.summary.counts.pass++;
					ctx.summary.counts.failTotal += itemFailTotal(subResult.result);
					break;
				// Serious error but returned without uncaught exception.
				case 'error':
					ctx.summary.counts.error++;
					ctx.summary.counts.failTotal += itemFailTotal(subResult.result);
					break;
				// Execution skipped due to some reason other than errors.
				case 'skip':
					ctx.summary.counts.skip++;
					ctx.summary.counts.failTotal += itemFailTotal(subResult.result);
					break;
				// Default fail if nothing else matches outcome returned. The returned
				// outcome should match one of the supported cases. If not, something
				// went wrong.
				case 'fail':
				default:
					ctx.summary.counts.fail++;
					ctx.summary.counts.failTotal += itemFailTotalWhenFailed(subResult.result);
					break;
			}
		}

		// Calculate outcome percentages AFTER all outcomes have been checked.
		verifierCountsPct(ctx.summary.counts);

		// Stop iterating over collection when
		const maxFails = numberValue(params?.flags?.maxFails, Defaults.Verifier.MaxFails);
		const maxErrors = numberValue(params?.flags?.maxErrors, Defaults.Verifier.MaxErrors);

		ctx.summary.counts.maxErrors = maxErrors;
		ctx.summary.counts.maxFails = maxFails;

		if (ctx.summary.counts.error > maxErrors) {
			ctx.outcome = 'error';
		} else if (ctx.summary.counts.failTotal > maxFails) {
			// Every failed matcher below this level counts against the threshold, including
			// those inside items that failed. Counting each failed item as 1 fail would let
			// each level forgive up to maxFails again, e.g. a statement with 3 failed matchers
			// was 1 fail for its rule.
			ctx.outcome = 'fail';
		} else {
			// Fails within the maxFails threshold are forgiven: they don't change
			// the outcome, but are always surfaced in stats.
			ctx.summary.counts.forgivenFails = ctx.summary.counts.failTotal;
			ctx.outcome = 'pass';
		}
	} catch (e: unknown) {
		const msg = e instanceof Error ? e.message : 'nonerror_type';
		ctx.outcome = 'error';
		errorCode = `executor_exception:${msg}`;
	}

	return {result: ctx, errorCode: errorCode};
}
