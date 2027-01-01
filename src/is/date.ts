/**
 * Determine if `value` is a `Date` object holding a real time: `new Date('x')`, whose time is
 * `NaN`, fails. Dates from other realms, like iframes, pass. Strings and numbers fail, even
 * when they could be parsed as dates. Use `isIsoDate` or `isIsoDateTime` for date strings.
 * Type guard for `Date`.
 * @param value
 *
 * @category Matcher Predicate Functions
 */
export function isDate(value: unknown): value is Date {
	if (typeof value !== 'object' || value === null) {
		return false;
	}

	// `getTime` throws for anything that isn't a real Date, including objects that fake one with
	// `Symbol.toStringTag` or `Date.prototype`, and works for Dates from other realms.
	try {
		return !Number.isNaN(Date.prototype.getTime.call(value as Date));
	} catch {
		return false;
	}
}
