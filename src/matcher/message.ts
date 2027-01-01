/**
 * Readable failure messages for matchers, like `Must be at most 100` or
 * `Length must be at least 8`. Unlike failed matcher descriptions, they never include the value
 * being verified, so they're safe to show to users and to log.
 */

type Phrase = (params: readonly unknown[], inContains: boolean) => string;

/** Matcher argument as text. Lists are joined with commas. */
function arg(value: unknown): string {
	if (Array.isArray(value)) {
		return value.map((item) => arg(item)).join(', ');
	}

	if (typeof value === 'bigint') {
		return `${value}n`;
	}

	// Template literals throw on symbols. String() does not.
	return String(value);
}

function items(n: unknown): string {
	return n === 1 ? '1 item' : `${arg(n)} items`;
}

/** What each matcher requires, as a verb phrase after `must`. */
const phrases: Record<string, Phrase> = {
	'<': (p) => `be less than ${arg(p[0])}`,
	'<=': (p) => `be at most ${arg(p[0])}`,
	'>': (p) => `be greater than ${arg(p[0])}`,
	'>=': (p) => `be at least ${arg(p[0])}`,
	'===': (p) => `be ${arg(p[0])}`,
	between: (p) => `be between ${arg(p[0])} and ${arg(p[1])}`,
	'divisible by': (p) => `be divisible by ${arg(p[0])}`,
	even: () => 'be an even integer',
	odd: () => 'be an odd integer',
	int: () => 'be an integer',
	uint: () => 'be a whole number, 0 or greater',
	positiveInt: () => 'be a positive integer',
	negativeInt: () => 'be a negative integer',
	NaN: () => 'be NaN',
	empty: () => 'be empty',
	truthy: () => 'be truthy',
	iterable: () => 'be iterable',
	array: () => 'be an array',
	type: (p) => `be of type ${arg(p[0])}`,
	atLeastOneType: (p) => `match one of the types ${arg(p[0])}`,
	oneOf: (p, inContains) => (inContains ? `contain one of ${arg(p[0])}` : `be one of ${arg(p[0])}`),
	allOf: (p) => `contain all of ${arg(p[0])}`,
	noneOf: (p) => `contain none of ${arg(p[0])}`,
	atLeast: (p) => `contain at least ${items(p[0])}`,
	atMost: (p) => `contain at most ${items(p[0])}`,
	exactly: (p) => `contain exactly ${items(p[0])}`,
	pattern: (p) => `match the pattern ${arg(p[0])}`,
	satisfy: (p) => (p.length > 0 ? `satisfy ${arg(p[0])}` : 'pass a custom check'),
	haveProperty: (p) => `have the property ${arg(p[0])}`,
	havePropertyWithType: (p) => `have the property ${arg(p[0])} with type ${arg(p[1])}`,
	ipv4Addr: () => 'be an IPv4 address',
	ipv6Addr: () => 'be an IPv6 address',
	html5Tag: () => 'be an HTML5 tag name',
	email: () => 'be an email address',
	uuid: () => 'be a UUID',
	isoDate: () => 'be a date like 2024-01-31',
	isoDateTime: () => 'be a date and time like 2024-01-31T09:30:00Z'
};

/**
 * Readable failure message for a matcher.
 * @param path			Block names and the matcher name, like `['has', 'not', '<']`. The matcher
 *						name is last.
 * @param params		Matcher arguments.
 * @param targetProp	Property the matcher checks instead of the value, like `length`.
 * @internal
 */
export function matcherMessage(
	path: readonly string[],
	params: readonly unknown[],
	targetProp: string
): string {
	const name = path[path.length - 1] ?? '';
	const blocks = path.slice(0, -1);
	const inContains = blocks.some((block) => block === 'contains' || block === 'contain');
	const phrase = phrases[name]?.(params, inContains) ?? `pass ${name}`;
	const not = blocks.includes('not') ? ' not' : '';
	const subject = targetProp === '' ? 'Must' : `${targetProp[0].toUpperCase()}${targetProp.slice(1)} must`;

	return `${subject}${not} ${phrase}`;
}
