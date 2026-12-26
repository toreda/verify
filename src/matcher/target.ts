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

import {type BaseObject} from '@toreda/types';
import {hasProperty} from '@toreda/strong-types';
import {Tracer} from '../tracer';

/**
 * Get the value a matcher should check. Returns the tracer's target property from `value`
 * when one is set, or `undefined` if `value` doesn't have it. Otherwise returns `value`.
 *
 * @category Matcher Factory Functions
 */
export function matcherTarget(tracer: Tracer, value?: unknown): unknown {
	if (!tracer || value === null || value === undefined) {
		return value;
	}

	const propName = tracer.targetPropName();
	if (!propName) {
		return value;
	}

	// Never fall back to the value itself. `5` has no length and must not be treated as one.
	if (!hasProperty(value, propName)) {
		return undefined;
	}

	const base = value as BaseObject;
	return base[propName];
}
