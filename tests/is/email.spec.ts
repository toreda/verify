import {isEmail} from '../../src/is/email';

describe('isEmail', () => {
	it.each([
		'a@example.com',
		'first.last+tag@sub.example.co.uk',
		"o'brien@example.com",
		'a!#$%&*+/=?^_`{|}~-@example.com',
		'user@localhost',
		'a@xn--nxasmq6b.com',
		'A@EXAMPLE.COM',
		`${'a'.repeat(64)}@example.com`,
		`a@${'b'.repeat(63)}.com`
	])(`should return true for %s`, (value) => {
		expect(isEmail(value)).toBe(true);
	});

	it.each([
		'',
		'a',
		'@example.com',
		'a@',
		'a@@example.com',
		'a b@example.com',
		' a@example.com',
		'a@example.com ',
		'a@-example.com',
		'a@example-.com',
		'a@example..com',
		'a@.example.com',
		'a@example.com.',
		'"a"@example.com',
		'a@exämple.com',
		'a@[127.0.0.1]',
		`${'a'.repeat(65)}@example.com`,
		`a@${'b'.repeat(64)}.com`,
		`a@${'b.'.repeat(126)}co`
	])(`should return false for %j`, (value) => {
		expect(isEmail(value)).toBe(false);
	});

	it(`should return false for values that aren't strings`, () => {
		for (const value of [undefined, null, 1, {}, ['a@b.co'], new String('a@b.co')]) {
			expect(isEmail(value)).toBe(false);
		}
	});
});
