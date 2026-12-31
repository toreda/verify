import {type LogLike} from '@toreda/shared-types';
import {mockLog} from '../_util/log';
import {NestedRootSchema} from '../_data/nested';

describe('Schema Nested', () => {
	let base: LogLike;

	beforeAll(async () => {
		base = mockLog();
	});

	describe('Constructor', () => {
		it(`should create Nested root`, () => {
			expect(() => {
				const _instance = new NestedRootSchema(base);
			}).not.toThrow();
		});
	});
});
