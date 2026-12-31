import {isIpv4Quads} from '../../../src/is/ipv4/quads';

describe('isIpv4Quads', () => {
	for (const value of ['0.0.0.0', '192.168.1.1', '255.255.255.255']) {
		it(`should return true for '${value}'`, () => {
			expect(isIpv4Quads(value)).toBe(true);
		});
	}

	for (const value of ['256.0.0.1', '1.2.3', '1.2.3.4.5', '01.2.3.4', '', 'a.b.c.d']) {
		it(`should return false for '${value}'`, () => {
			expect(isIpv4Quads(value)).toBe(false);
		});
	}

	for (const value of [undefined, null, 1234, {}, ['1', '2', '3', '4'], new String('1.2.3.4')]) {
		it(`should return false for non-string ${Object.prototype.toString.call(value)} without throwing`, () => {
			expect(isIpv4Quads(value)).toBe(false);
		});
	}
});
