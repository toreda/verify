import {isIpv4Addr} from '../../src/is/ipv4/addr';
import {isIpv6Addr} from '../../src/is/ipv6/addr';
import {ruleOutcome} from '../_util/rule/check';

describe('Network rules', () => {
	describe('isIpv4Addr', () => {
		it.each(['192.168.1.1', '255.255.255.255', '1.0.0.0', ' 10.0.0.1 '])(
			`should return true for %p`,
			(value) => {
				expect(isIpv4Addr(value)).toBe(true);
			}
		);

		it.each([
			'1.2.3.999',
			'256.1.1.1',
			'a.b.c.d',
			'1x.2.3.4',
			'1.2.3',
			'1.2.3.4.5',
			'1..2.3',
			'01.2.3.4',
			'1.2.3.04',
			'0.1.2.3',
			'1.2.3.4 5',
			'',
			5,
			null,
			undefined
		])(`should return false for %p`, (value) => {
			expect(isIpv4Addr(value)).toBe(false);
		});
	});

	describe('isIpv6Addr', () => {
		it.each([
			'::1',
			'::',
			'2001:db8::1',
			'fe80:0:0:0:0:0:0:1',
			'2001:0db8:85a3:0000:0000:8a2e:0370:7334',
			'ABCD::',
			'1:2:3:4:5:6:7::',
			'::ffff:192.168.1.1',
			' ::1 '
		])(`should return true for %p`, (value) => {
			expect(isIpv6Addr(value)).toBe(true);
		});

		it.each([
			'hello',
			'1.2.3.4',
			'1:2:3:4:5:6:7',
			'1:2:3:4:5:6:7:8:9',
			'1:2:3:4:5:6:7:8::',
			'1::2::3',
			'12345::',
			':1:2:3:4:5:6:7',
			'::ffff:1.2.3',
			'::ffff:1.2.3.999',
			'1.2.3.4::',
			'fe80::1%eth0',
			'',
			5,
			null
		])(`should return false for %p`, (value) => {
			expect(isIpv6Addr(value)).toBe(false);
		});
	});

	describe('matchers', () => {
		it(`should check ipv4addr`, async () => {
			expect(await ruleOutcome((v) => v.is.an.ipv4addr(), '192.168.1.1')).toBe('pass');
			expect(await ruleOutcome((v) => v.is.an.ipv4addr(), '1.2.3.999')).toBe('fail');
			expect(await ruleOutcome((v) => v.is.a.ipv4addr(), 5)).toBe('fail');
		});

		it(`should check ipv6addr`, async () => {
			expect(await ruleOutcome((v) => v.is.an.ipv6addr(), '::1')).toBe('pass');
			expect(await ruleOutcome((v) => v.is.an.ipv6addr(), 'hello')).toBe('fail');
			expect(await ruleOutcome((v) => v.is.an.ipv6addr(), '1.2.3.4')).toBe('fail');
		});
	});
});
