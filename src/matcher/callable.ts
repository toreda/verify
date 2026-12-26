/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2026 Toreda, Inc.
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
import type {BlockFlags} from '../block/flags';
import {type Primitive} from '@toreda/types';
import {type Predicate} from '../predicate';
import {type Id, booleanValue, stringValue} from '@toreda/strong-types';
import {type Verifier} from '../verifier';
import {type VerifierResult} from '../verifier/result';
import {verifierResult} from '../verifier/result';
import {matcherMkId} from './mk/id';
import {type MatcherData} from './data';
import {Tracer} from '../tracer';
import {type VerifierCheck, type VerifierCheckable, verifierCheckFate} from '../verifier/check';
import {type VerifierFlags} from '../verifier/flags';
import Defaults from '../defaults';

/**
 * @category Matchers
 */
export class MatcherCallable<InputT = unknown> implements Verifier, VerifierCheckable<InputT> {
	public readonly id: Id;
	public readonly predicate: Predicate<InputT>;
	public readonly flags: BlockFlags;
	public readonly stored: Map<string, Primitive>;
	public readonly tracer: Tracer;
	private readonly argsValid: boolean;
	private readonly supports?: (value: unknown) => boolean;

	constructor(matcherId: number, data: MatcherData<InputT>) {
		this.predicate = data.fn;
		this.argsValid = data.argsValid !== false;
		this.supports = data.supports;
		this.stored = new Map<string, Primitive>();
		this.flags = this.mkFlags(data?.flags);
		this.id = matcherMkId<InputT>(matcherId, data);

		// Traces the path & names of each block accessed to reach this matcher. Used
		// for error reporting, debugging, and diagnostics.
		this.tracer = data.tracer.child(data.name);

		if (Array.isArray(data.params)) {
			this.tracer.addParam(...data.params);
		}
	}

	/**
	 * Create fully formed flags object with each property set to either a valid provided
	 * value, or set to the default value.
	 *
	 * @param input
	 */
	public mkFlags(input?: Partial<BlockFlags>): BlockFlags {
		const flags: BlockFlags = {
			invertResult: booleanValue(input?.invertResult, false)
		};

		if (input?.op !== undefined) {
			flags.op = input.op;
		}

		return flags;
	}

	/**
	 * Apply relevant result modifiers and transform the result value accordingly.
	 *
	 * @param result
	 */
	public applyMods(result: boolean): boolean {
		if (this.flags.invertResult === true) {
			return !result;
		}

		return result;
	}

	public async verify(value?: InputT | null, flags?: VerifierFlags): Promise<Fate<VerifierResult>> {
		return verifierCheckFate(await this.check(value, flags));
	}

	/**
	 * @internal
	 */
	public canCheck(): boolean {
		return this.verify === MatcherCallable.prototype.verify;
	}

	/**
	 * Same as `verify`, but returns the result without a `Fate`.
	 * @internal
	 */
	public async check(value?: InputT | null, flags?: VerifierFlags): Promise<VerifierCheck> {
		const ctx = verifierResult<InputT>({
			name: 'predicate'
		});
		let errorCode = '';

		try {
			ctx.outcome = (await this.test(value)) ? 'pass' : 'fail';
		} catch (e: unknown) {
			const msg = e instanceof Error ? e.message : 'nonerr_type';

			errorCode = `exception: ${msg}`;
			ctx.outcome = 'error';
		}

		if (ctx.outcome !== 'pass') {
			const valueLabel = stringValue(flags?.valueLabel, Defaults.Verifier.ValueLabel);
			// Value is passed in, not stored in the tracer, because concurrent calls share the tracer.
			const failed = this.tracer.explain({objName: valueLabel, value: value});
			ctx.failedMatchers.push(this.argsValid ? failed : `${failed} (invalid arguments)`);
		}

		return {result: ctx, errorCode: errorCode};
	}

	private async test(value?: InputT | null): Promise<boolean> {
		// Checked before `applyMods` so `not` can't turn these into a pass.
		if (!this.argsValid || (this.supports && !this.supports(value))) {
			return false;
		}

		return this.applyMods(await this.predicate(value)) === true;
	}
}
