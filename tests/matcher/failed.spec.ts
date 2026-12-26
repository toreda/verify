import {Fate} from '@toreda/fate';
import {Ruleset} from '../../src/ruleset';
import {type VerifierResult, verifierResult} from '../../src/verifier/result';
import {verify} from '../../src/verify';

describe('Failed matchers', () => {
	it(`should fail when a rule rejects a symbol value`, async () => {
		const ruleset = new Ruleset<unknown>();
		ruleset.add(ruleset.value().must.be.greaterThan(5));
		const result = await ruleset.verify(Symbol('s'));

		expect(result.data?.outcome).toBe('fail');
		expect(result.data?.failedMatchers).toEqual(['value (Symbol(s)) [3 items] must be > 5']);
	});

	it(`should describe each value when verify calls overlap`, async () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().must.be.greaterThan(5));
		const results = await Promise.all(
			[1, 2, 3].map((value) => ruleset.verify(value, {valueLabel: `v${value}`}))
		);

		expect(results.map((result) => result.data?.failedMatchers)).toEqual([
			['v1 (1) [3 items] must be > 5'],
			['v2 (2) [3 items] must be > 5'],
			['v3 (3) [3 items] must be > 5']
		]);
	});

	it(`should only include each matcher's own params in chained rules`, async () => {
		const ruleset = new Ruleset<number>();
		ruleset.add(ruleset.value().is.greaterThan(5).and.is.lessThan(1));
		const result = await ruleset.verify(3);

		expect(result.data?.failedMatchers).toEqual([
			'value (3) [2 items] is > 5',
			'value (3) [4 items] is > is < 1'
		]);
	});

	it(`should not pass when a sub-verifier fails without counting an error`, async () => {
		const item = {
			verify: async (): Promise<Fate<VerifierResult>> => {
				const fate = new Fate<VerifierResult>({data: verifierResult({name: 'item'})});
				return fate.setErrorCode('executor_exception:test');
			}
		};
		const result = await verify<unknown, any>({name: 'items', collection: [item], value: 1});

		expect(result.data?.outcome).toBe('error');
		expect(result.data?.summary.counts.error).toBe(1);
	});
});
