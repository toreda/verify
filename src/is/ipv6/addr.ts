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

import {isIpv4Quads} from '../ipv4/quads';

const GROUP = /^[0-9a-f]{1,4}$/i;
const MAX_GROUPS = 8;

/**
 * Determine if value is an IPv6 address. Supports `::` compression and addresses ending
 * with an IPv4 address, e.g. `::ffff:192.168.1.1`. Whitespace around the address is
 * ignored. Zone IDs and prefix lengths are not supported.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isIpv6Addr(value: unknown): value is string {
	if (typeof value !== 'string') {
		return false;
	}

	const addr = value.trim();
	const halves = addr.split('::');
	if (halves.length > 2) {
		return false;
	}

	const groups = halves.flatMap((half) => (half === '' ? [] : half.split(':')));
	let count = groups.length;

	// IPv4 address is only allowed at the end, where it takes the place of 2 groups.
	const last = groups[groups.length - 1];
	if (last !== undefined && last.includes('.')) {
		if (!addr.endsWith(last) || !isIpv4Quads(last)) {
			return false;
		}

		groups.pop();
		count++;
	}

	if (!groups.every((group) => GROUP.test(group))) {
		return false;
	}

	// `::` replaces at least one group.
	return halves.length === 2 ? count < MAX_GROUPS : count === MAX_GROUPS;
}
