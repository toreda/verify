import Defaults from '../../src/defaults';
import {SchemaVerifyConfig} from '../../src/verify/config';

describe('SchemaVerifyConfig', () => {
	it(`should use defaults without flags`, () => {
		const cfg = new SchemaVerifyConfig();

		expect(cfg.failOnEmptyInputObject).toBe(Defaults.Schema.FailOnEmptyInputObject);
		expect(cfg.failOnEmptySchema).toBe(Defaults.Schema.FailOnEmptySchema);
		expect(cfg.skipFirstTracerChild).toBe(Defaults.Schema.SkipFirstTracerChild);
		expect(cfg.minFieldCount).toBe(Defaults.Schema.MinFieldCount);
		expect(cfg.maxFieldCount).toBe(Defaults.Schema.MaxFieldCount);
	});

	it(`should use valid flags`, () => {
		const cfg = new SchemaVerifyConfig({
			failOnEmptyInputObject: true,
			failOnEmptySchema: true,
			skipFirstTracerChild: true,
			minFieldCount: 2,
			maxFieldCount: 10
		});

		expect(cfg.failOnEmptyInputObject).toBe(true);
		expect(cfg.failOnEmptySchema).toBe(true);
		expect(cfg.skipFirstTracerChild).toBe(true);
		expect(cfg.minFieldCount).toBe(2);
		expect(cfg.maxFieldCount).toBe(10);
	});

	it(`should accept 0 field counts`, () => {
		const cfg = new SchemaVerifyConfig({minFieldCount: 0, maxFieldCount: 0});

		expect(cfg.minFieldCount).toBe(0);
		expect(cfg.maxFieldCount).toBe(0);
	});

	for (const value of [-1, 2.5, NaN, Infinity, '3', null]) {
		it(`should use default field counts for invalid value ${String(value)}`, () => {
			const cfg = new SchemaVerifyConfig({minFieldCount: value as any, maxFieldCount: value as any});

			expect(cfg.minFieldCount).toBe(Defaults.Schema.MinFieldCount);
			expect(cfg.maxFieldCount).toBe(Defaults.Schema.MaxFieldCount);
		});
	}

	for (const value of ['true', 1, null]) {
		it(`should use default booleans for non-boolean value ${String(value)}`, () => {
			const cfg = new SchemaVerifyConfig({failOnEmptySchema: value as any});

			expect(cfg.failOnEmptySchema).toBe(Defaults.Schema.FailOnEmptySchema);
		});
	}

	it(`should keep its values after reset`, () => {
		const cfg = new SchemaVerifyConfig({failOnEmptySchema: true, maxFieldCount: 4});
		cfg.reset();

		expect(cfg.failOnEmptySchema).toBe(true);
		expect(cfg.maxFieldCount).toBe(4);
	});
});
