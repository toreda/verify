import {isDate} from '../is/date';
import {type TypeName} from '../type/name';

/**
 * Readable schema error messages, like `Required` or `Expected a string, received a number`.
 * They describe values by kind and never include them, so they're safe to show to users and
 * to log.
 */

/** Each built-in type, as the value it expects. */
export const schemaTypeLabels: Readonly<Record<TypeName, string>> = {
	array: 'an array',
	bigint: 'a bigint',
	boolean: 'a boolean',
	date: 'a valid Date',
	email: 'an email address',
	function: 'a function',
	int: 'an integer',
	isodate: 'a date like 2024-01-31',
	isodatetime: 'a date and time like 2024-01-31T09:30:00Z',
	iterable: 'an iterable value',
	null: 'null',
	number: 'a number',
	object: 'an object',
	string: 'a string',
	symbol: 'a symbol',
	time: 'a Time',
	uint: 'a whole number, 0 or greater',
	undefined: 'undefined',
	url: 'an http or https URL',
	uuid: 'a UUID'
};

function article(word: string): string {
	return /^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`;
}

/**
 * Describe the kind of a received value, like `a string`, `a negative integer`, or `a Date`.
 * @internal
 */
export function schemaReceivedLabel(value: unknown): string {
	if (value === null) {
		return 'null';
	}

	switch (typeof value) {
		case 'undefined':
			return 'undefined';
		case 'string':
			return value === '' ? 'an empty string' : 'a string';
		case 'number':
			if (Number.isNaN(value)) {
				return 'NaN';
			}
			if (!Number.isFinite(value)) {
				return value > 0 ? 'Infinity' : '-Infinity';
			}
			if (!Number.isInteger(value)) {
				return 'a decimal number';
			}
			return value < 0 ? 'a negative integer' : 'an integer';
		case 'bigint':
			return 'a bigint';
		case 'boolean':
			return 'a boolean';
		case 'symbol':
			return 'a symbol';
		case 'function':
			return 'a function';
	}

	if (Array.isArray(value)) {
		return 'an array';
	}

	if (value instanceof Date && !isDate(value)) {
		return 'an invalid Date';
	}

	const proto: unknown = Object.getPrototypeOf(value);
	const name = (proto as {constructor?: {name?: unknown}} | null)?.constructor?.name;
	if (proto === null || proto === Object.prototype || typeof name !== 'string' || name === '') {
		return 'an object';
	}

	return article(name);
}

/**
 * An enum value as written in code, like `'admin'`, `2`, or `5n`.
 * @internal
 */
export function schemaLiteral(value: unknown): string {
	if (typeof value === 'string') {
		return `'${value}'`;
	}

	return typeof value === 'bigint' ? `${value}n` : String(value);
}

/**
 * Join alternatives: `a`, `a or b`, `a, b, or c`.
 * @internal
 */
export function schemaJoinOr(parts: readonly string[]): string {
	if (parts.length <= 2) {
		return parts.join(' or ');
	}

	return `${parts.slice(0, -1).join(', ')}, or ${parts[parts.length - 1]}`;
}

/**
 * Join messages into one, lowercasing each after the first: `Must be x, and must be y`.
 * @internal
 */
export function schemaJoinMessages(messages: readonly string[], joiner: string): string {
	return messages
		.filter((message) => message !== '')
		.map((message, i) => (i === 0 ? message : `${message[0].toLowerCase()}${message.slice(1)}`))
		.join(joiner);
}
