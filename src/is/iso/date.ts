import {type IsoDate} from '../../brand';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Determine if `year`, `month`, and `day` form a real date in the Gregorian calendar, like
 * February 29 only in leap years.
 * @internal
 */
export function isCalendarDate(year: number, month: number, day: number): boolean {
	if (month < 1 || month > 12 || day < 1) {
		return false;
	}

	const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
	const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
	return day <= days;
}

/**
 * Determine if `value` is a date string in the ISO 8601 and RFC 3339 form `YYYY-MM-DD`, like
 * `'2024-02-29'`, that names a real date: `'2023-02-29'` and `'2024-13-01'` fail. Years are
 * 4 digits. Type guard for `IsoDate`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isIsoDate(value: unknown): value is IsoDate {
	if (typeof value !== 'string') {
		return false;
	}

	const match = ISO_DATE.exec(value);
	return match !== null && isCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
}
