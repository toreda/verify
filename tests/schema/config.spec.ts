import {SchemaConfig} from '../../src/schema/config';

describe('SchemaConfig', () => {
	it(`should default strict to false`, () => {
		expect(new SchemaConfig().strict).toBe(false);
		expect(new SchemaConfig({}).strict).toBe(false);
	});

	it(`should use a boolean strict option`, () => {
		expect(new SchemaConfig({strict: true}).strict).toBe(true);
		expect(new SchemaConfig({strict: false}).strict).toBe(false);
	});

	for (const value of ['true', 1, null]) {
		it(`should default strict to false for non-boolean ${String(value)}`, () => {
			expect(new SchemaConfig({strict: value as any}).strict).toBe(false);
		});
	}
});
