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

import {type BlockInit} from '../../block/init';
import {BlockLink} from '../../block/link';
import {type Predicate} from '../../predicate';
import {type SchemaFieldType} from '../../schema/field/type';
import {valueIsType, valueTypeSupported} from '../../value/is/type';
import {type MatcherFactory} from '../factory';

/**
 * Create matcher which determines if the chain value matches the named type. Unsupported
 * type names always fail, even with `not`.
 * @param init		Parameters needed to create a `BlockLink` instance.
 *
 * @category Matcher Factory Functions
 */
export function matcherMkType<InputT = unknown>(
	init: BlockInit<InputT>
): MatcherFactory<InputT, SchemaFieldType<InputT>, BlockLink<InputT>> {
	return (typeName: SchemaFieldType<InputT>): BlockLink<InputT> => {
		// Link object MUST BE created during matcher func invocation. Moving it out into the surrounding closure
		// will cause infinite recursion & stack overflow.
		const link = new BlockLink<InputT>(init);

		const func: Predicate<InputT> = async (value?: InputT | null): Promise<boolean> => {
			return valueIsType(value, typeName as string);
		};

		init.stmt.addMatcher({
			fn: func,
			name: 'type',
			flags: init.flags,
			tracer: init.tracer,
			params: [typeName],
			argsValid: valueTypeSupported(typeName)
		});

		return link;
	};
}
