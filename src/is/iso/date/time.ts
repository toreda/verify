import {type IsoDateTime} from '../../../brand';
import {isCalendarDate} from '../date';

const ISO_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-](\d{2}):(\d{2}))$/;

/**
 * Determine if `value` is a date and time string in the RFC 3339 form, like
 * `'2024-02-29T13:45:00Z'` or `'2024-02-29T13:45:00.123+02:00'`, which is what
 * `Date.prototype.toISOString` returns. The offset, `Z` or `+HH:MM`, is required, because a time
 * without one doesn't name a single moment. `T` and `Z` must be uppercase. Seconds are required
 * and can have a fraction. The date must be real, hours go up to `23`, and leap seconds (`:60`)
 * fail, since JavaScript dates can't represent them. Type guard for `IsoDateTime`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isIsoDateTime(value: unknown): value is IsoDateTime {
	if (typeof value !== 'string') {
		return false;
	}

	const match = ISO_DATE_TIME.exec(value);
	if (match === null || !isCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]))) {
		return false;
	}

	const [hour, minute, second] = [Number(match[4]), Number(match[5]), Number(match[6])];
	if (hour > 23 || minute > 59 || second > 59) {
		return false;
	}

	// Offset groups are absent for `Z`.
	return match[7] === undefined || (Number(match[7]) <= 23 && Number(match[8]) <= 59);
}
