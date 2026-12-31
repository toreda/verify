import {isResult, type Result, resultFail, resultOk} from '../src/result';
import {Ruleset} from '../src/ruleset';
import {Schema} from '../src/schema';
import {verifyUrl} from '../src/verify/url';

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

	describe('resultFail with path', () => {
		it(`should include a frozen copy of the path`, () => {
			const path = ['tags', 2];
			const result = resultFail('bad', path);
			path.push('x');

			expect(result).toEqual({ok: false, data: null, errorCode: 'bad', path: ['tags', 2]});
			expect(Object.isFrozen(result.path)).toBe(true);
		});

		it(`should leave out path when not given`, () => {
			expect('path' in resultFail('bad')).toBe(false);
		});
	});

	describe('ReportResult', () => {
		it(`should have the value and the report when rules pass`, () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(0));
			const result = ruleset.verify(5);

			expect(result.ok).toBe(true);
			expect(result.data).toBe(5);
			expect(result.errorCode).toBe('');
			expect(result.report.outcome).toBe('pass');
		});

		it(`should have rules_fail and the report when a rule fails`, () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(0));
			const result = ruleset.verify(-5);

			expect(result.ok).toBe(false);
			expect(result.data).toBe(null);
			expect(result.errorCode).toBe('rules_fail');
			expect(result.report.failedMatchers).toEqual(['value (-5) is > 0']);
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

		it(`should be frozen for rulesets`, () => {
			const ruleset = new Ruleset<number>();
			ruleset.add(ruleset.value().is.greaterThan(0));

			expect(Object.isFrozen(ruleset.verify(5))).toBe(true);
			expect(Object.isFrozen(ruleset.verify(-5))).toBe(true);
		});

		it(`should be frozen for schemas`, () => {
			const schema = new Schema({name: 'S', fields: {a: 'number'}});
			const failed = schema.verify({a: 'x'});

			expect(Object.isFrozen(schema.verify({a: 1}))).toBe(true);
			expect(Object.isFrozen(failed)).toBe(true);
			expect(Object.isFrozen(failed.ok ? null : failed.path)).toBe(true);
		});
	});
});
