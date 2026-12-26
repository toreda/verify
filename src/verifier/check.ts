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
import {type VerifierFlags} from './flags';
import {type VerifierResult} from './result';

/**
 * Verification result without a `Fate`. Creating a `Fate` costs more than running a typical
 * matcher, so they are only created for results returned to callers.
 *
 * @category Verifiers
 */
export interface VerifierCheck {
	result: VerifierResult;
	/** Empty when verification finished without an exception. */
	errorCode: string;
}

/**
 * Verifier which can return its result without a `Fate`.
 *
 * @category Verifiers
 */
export interface VerifierCheckable<ValueT = unknown> {
	check(value?: ValueT | null, flags?: VerifierFlags): Promise<VerifierCheck>;
	/** `false` when `verify` was replaced, e.g. by a subclass, and must be called instead of `check`. */
	canCheck(): boolean;
}

/**
 * Create the `Fate` returned to callers from a check result.
 * @param check
 *
 * @category Verifiers
 */
export function verifierCheckFate(check: VerifierCheck): Fate<VerifierResult> {
	const fate = new Fate<VerifierResult>({
		data: check.result
	});

	return check.errorCode ? fate.setErrorCode(check.errorCode) : fate.setSuccess(true);
}
