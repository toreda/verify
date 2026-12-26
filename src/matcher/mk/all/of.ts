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

import {type BlockInit} from '../../../block/init';
import {BlockLink} from '../../../block/link';
import {type Predicate} from '../../../predicate';
import {type Collection, collectionItems, isCollection} from '../../../collection';
import {type Primitive} from '@toreda/types';
import {type MatcherFactory} from '../../factory';

/**
 * Create matcher which determines if the chain value, an array, `Set`, or `Map`, contains
 * every listed element. Passes when the list is empty. `Map` elements are its values.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkAllOf<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, Primitive[], BlockLink<InputT>> {
	return (right: Primitive[]): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);
		const argsValid = Array.isArray(right);
		// Created once so checks don't scan the list for each element.
		const listed = new Set<unknown>(argsValid ? right : []);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			if (listed.size === 0) {
				return true;
			}

			const missing = new Set<unknown>(listed);
			for (const item of collectionItems(value as Collection)) {
				if (missing.delete(item) && missing.size === 0) {
					return true;
				}
			}

			return false;
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'allOf',
			flags: init.flags,
			tracer: init.tracer,
			params: [right],
			argsValid: argsValid,
			supports: isCollection
		});

		return link;
	};
}
