
import {type Id, idMake} from '@toreda/strong-types';
import {type MatcherData} from '../data';

/**
 *
 * @param			flags
 *
 * @category		Matcher
 */
export function matcherMkId<ValueT = unknown>(matcherId: number, data: MatcherData<ValueT>): Id {
	const id = idMake('');

	const invert = data.flags?.invertResult === true ? '^' : '';
	id(`${matcherId} ${data.name} ${invert}`);

	return id;
}
