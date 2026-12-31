import {verifyUrl} from '../../src/verify/url';

describe('verifyUrl', () => {
	const valid = [
		'https://www.toreda.com',
		'http://localhost:3000/path?query=1#hash',
		'https://192.168.1.1',
		'https://[::1]:8080/',
		'https://user:pass@example.com/a/b',
		'HTTPS://EXAMPLE.COM'
	];

	for (const value of valid) {
		it(`should pass for '${value}'`, () => {
			const result = verifyUrl(value);

			expect(result.ok()).toBe(true);
			expect(result.errorCode()).toBe('');
			expect(result.data).toBe(value);
		});
	}

	const badFormat = [
		{value: 'not a url', label: 'plain text'},
		{value: 'www.toreda.com', label: 'no protocol'},
		{value: 'https://', label: 'protocol only'},
		{value: '/relative/path', label: 'relative path'},
		{value: 'https://exa mple.com', label: 'space in host'},
		{value: 'https://example.com/a b', label: 'space in path'},
		{value: 'https://example.com/a\nb', label: 'newline in path'},
		{value: 'https://example.com/a\tb', label: 'tab in path'},
		{value: 'https://example.com/\u0001', label: 'control character'},
		{value: 'https://example.com/\u007f', label: 'DEL character'},
		{value: 'https:example.com', label: 'special scheme without //'},
		{value: 'https:/example.com', label: 'special scheme with one /'},
		{value: 'https:\\\\example.com', label: 'backslashes instead of //'},
		{value: 'https://example.com\\path', label: 'backslash in path'},
		{value: 'https://example.com:99999', label: 'port out of range'},
		{value: '//example.com', label: 'protocol-relative URL'},
		{value: 'https:///example.com', label: 'three slashes'},
		{value: 'https:////example.com', label: 'four slashes'},
		{value: '1app://open', label: 'invalid scheme name'}
	];

	for (const testCase of badFormat) {
		it(`should fail with bad_format for ${testCase.label}`, () => {
			const result = verifyUrl(testCase.value);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe('bad_format');
			expect(result.data).toBeNull();
		});
	}

	const unsupported = [
		'javascript:alert(1)',
		'data:text/html,hi',
		'file:///etc/passwd',
		'mailto:a@b.com',
		'ftp://example.com',
		'myapp://open?id=1'
	];

	for (const value of unsupported) {
		it(`should fail with unsupported_value for '${value}' with default schemes`, () => {
			const result = verifyUrl(value);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe('unsupported_value');
			expect(result.data).toBeNull();
		});
	}

	describe('schemes flag', () => {
		const deepLinks = [
			{value: 'myapp://open?id=1', schemes: ['myapp']},
			{value: 'myapp:open', schemes: ['myapp']},
			{value: 'myapp:///path', schemes: ['myapp']},
			{value: 'myapp://', schemes: ['myapp']},
			{value: 'my-app.v2+beta://x', schemes: ['my-app.v2+beta']},
			{value: 'intent://scan/#Intent;scheme=zxing;end', schemes: ['intent']},
			{value: 'mailto:a@b.com', schemes: ['mailto']},
			{value: 'tel:+15551234', schemes: ['tel']},
			{value: 'file:///etc/hosts', schemes: ['file']},
			{value: 'wss://example.com/socket', schemes: ['wss']},
			{value: 'MYAPP://open', schemes: ['myapp']},
			{value: 'myapp://open', schemes: ['MyApp:']}
		];

		for (const testCase of deepLinks) {
			it(`should pass '${testCase.value}' with schemes ${JSON.stringify(testCase.schemes)}`, () => {
				const result = verifyUrl(testCase.value, {schemes: testCase.schemes});

				expect(result.errorCode()).toBe('');
				expect(result.ok()).toBe(true);
				expect(result.data).toBe(testCase.value);
			});
		}

		it(`should only allow listed schemes`, () => {
			const flags = {schemes: ['https', 'myapp']};

			expect(verifyUrl('https://example.com', flags).ok()).toBe(true);
			expect(verifyUrl('myapp://open', flags).ok()).toBe(true);
			expect(verifyUrl('http://example.com', flags).errorCode()).toBe('unsupported_value');
			expect(verifyUrl('otherapp://open', flags).errorCode()).toBe('unsupported_value');
		});

		it(`should still need // for special schemes when listed`, () => {
			expect(verifyUrl('file:/etc/hosts', {schemes: ['file']}).errorCode()).toBe('bad_format');
			expect(verifyUrl('wss:example.com', {schemes: ['wss']}).errorCode()).toBe('bad_format');
		});

		it(`should still need a host for http-like schemes when listed`, () => {
			expect(verifyUrl('wss://', {schemes: ['wss']}).errorCode()).toBe('bad_format');
			expect(verifyUrl('ftp:///x', {schemes: ['ftp']}).errorCode()).toBe('bad_format');
		});

		const badSchemes: unknown[] = [
			[],
			[''],
			[':'],
			['1app'],
			['my_app'],
			['my app'],
			['app://'],
			[12],
			[null],
			['https', 'bad scheme'],
			'https',
			null
		];

		for (const schemes of badSchemes) {
			it(`should fail with bad_arg_format for schemes ${JSON.stringify(schemes)}`, () => {
				const result = verifyUrl('https://example.com', {schemes: schemes as string[]});

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe('bad_arg_format');
			});
		}
	});

	for (const value of [undefined, null]) {
		it(`should fail with missing for ${value}`, () => {
			const result = verifyUrl(value);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe('missing');
		});
	}

	for (const value of [1, true, {}, [], new URL('https://example.com')]) {
		it(`should fail with bad_format for non-string ${Object.prototype.toString.call(value)}`, () => {
			const result = verifyUrl(value);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe('bad_format');
		});
	}

	it(`should trim the value by default and return the trimmed value`, () => {
		const result = verifyUrl('  https://example.com  ');

		expect(result.ok()).toBe(true);
		expect(result.data).toBe('https://example.com');
	});

	it(`should fail for surrounding whitespace when notrim is true`, () => {
		const result = verifyUrl(' https://example.com', {notrim: true});

		expect(result.ok()).toBe(false);
		expect(result.errorCode()).toBe('bad_format');
	});

	it(`should fail with too_short for an empty string`, () => {
		expect(verifyUrl('').errorCode()).toBe('too_short');
		expect(verifyUrl('   ').errorCode()).toBe('too_short');
	});

	it(`should pass URLs up to 2048 characters by default`, () => {
		const base = 'https://example.com/';
		const value = base + 'a'.repeat(2048 - base.length);

		expect(verifyUrl(value).ok()).toBe(true);
		expect(verifyUrl(value + 'a').errorCode()).toBe('too_long');
	});

	it(`should use length flags`, () => {
		expect(verifyUrl('https://example.com', {length: {max: 10}}).errorCode()).toBe('too_long');
		expect(verifyUrl('https://a.co', {length: {min: 20}}).errorCode()).toBe('too_short');
		expect(verifyUrl('https://example.com', {length: {min: 5, max: 30}}).ok()).toBe(true);
	});
});
