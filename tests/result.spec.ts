import {isResult, reportResult, type Result, resultFail, resultOk} from '../src/result';
import {Ruleset} from '../src/ruleset';
import {Schema} from '../src/schema';
import {verifyUrl} from '../src/verify/url';
import {mockLog} from './_util/log';

describe('Results', () => {
	describe('resultOk', () => {
		it(`should create a successful result`, () => {
			expect(resultOk(5)).toEqual({ok: true, data: 5, errorCode: ''});
		});

		it(`should be frozen`, () => {
			const result = resultOk(5);

			expect(Object.isFrozen(result)).toBe(true);
			expect(() => {
				(result as any).ok = false;
			}).toThrow(TypeError);
			expect(() => {
				(result as any).data = 6;
			}).toThrow(TypeError);
			expect(result.data).toBe(5);
		});
	});

	describe('resultFail', () => {
		it(`should create a failed result with null data`, () => {
			expect(resultFail('bad')).toEqual({ok: false, data: null, errorCode: 'bad'});
		});

		it(`should be frozen`, () => {
			const result = resultFail('bad');

			expect(Object.isFrozen(result)).toBe(true);
			expect(() => {
				(result as any).errorCode = '';
			}).toThrow(TypeError);
		});
	});

	describe('reportResult', () => {
		it(`should keep the report when verification failed`, () => {
			const report = {outcome: 'fail'};

			expect(reportResult(report, false)).toEqual({ok: false, data: report, errorCode: ''});
			expect(reportResult(report, false, 'threw')).toEqual({
				ok: false,
				data: report,
				errorCode: 'threw'
			});
		});

		it(`should be frozen`, () => {
			expect(Object.isFrozen(reportResult({}, true))).toBe(true);
		});
	});

	describe('narrowing', () => {
		it(`should narrow data with ok`, () => {
			const result: Result<string> = Math.random() >= 0 ? resultOk('abc') : resultFail('x');

			// Checked by `tsc -p tests`: data is a string when ok, and null otherwise.
			if (result.ok) {
				expect(result.data.toUpperCase()).toBe('ABC');
			} else {
				const data: null = result.data;
				expect(data).toBeNull();
			}
		});
	});

	describe('isResult', () => {
		it(`should accept results`, () => {
			expect(isResult(resultOk(1))).toBe(true);
			expect(isResult(resultFail('x'))).toBe(true);
			expect(isResult({ok: false, data: null, errorCode: ''})).toBe(true);
		});

		for (const value of [
			undefined,
			null,
			true,
			'ok',
			{},
			{ok: 'yes', errorCode: ''},
			{ok: true},
			{ok: () => true, errorCode: ''}
		]) {
			it(`should reject ${JSON.stringify(value) ?? String(value)}`, () => {
				expect(isResult(value)).toBe(false);
			});
		}
	});

	describe('results returned by the library', () => {
		it(`should be frozen for checks`, () => {
			expect(Object.isFrozen(verifyUrl('https://a.com'))).toBe(true);
			expect(Object.isFrozen(verifyUrl('nope'))).toBe(true);
		});

		it(`should be frozen for rulesets`, async () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(0));

			expect(Object.isFrozen(await ruleset.verify(5))).toBe(true);
			expect(Object.isFrozen(await ruleset.verify(-5))).toBe(true);
		});

		it(`should be frozen for schemas`, async () => {
			const base = mockLog();
			const schema = new Schema<any, any, any>({
				name: 'S',
				base,
				fields: [{name: 'a', types: ['number']}]
			});

			expect(Object.isFrozen(await schema.verify({data: {a: 1}, base}))).toBe(true);
			expect(Object.isFrozen(await schema.verify({data: {a: 'x'}, base}))).toBe(true);
			expect(Object.isFrozen(await schema.verifyAndTransform({data: {a: 1}, base}))).toBe(true);
		});
	});
});
