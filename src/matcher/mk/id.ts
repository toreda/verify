import {type MatcherData} from '../data';

/**
 * Create a matcher's id from its position in the statement, its name, and whether its
 * result is inverted.
 * @param			matcherId		Matcher position in its statement.
 * @param			data			Matcher data.
 *
 * @category		Matcher
 */
export function matcherMkId<ValueT = unknown>(matcherId: number, data: MatcherData<ValueT>): string {
	const invert = data.flags?.invertResult === true ? '^' : '';

	return `${matcherId} ${data.name} ${invert}`;
}
