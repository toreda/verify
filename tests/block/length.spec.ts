import {Ruleset} from '../../src/ruleset';
import {Tracer} from '../../src/tracer';
import {matcherTarget} from '../../src/matcher/target';

type Build = (value: any) => any;

async function outcome(build: Build, input: unknown): Promise<string | undefined> {
	const ruleset = new Ruleset<any>();
	ruleset.add(build(ruleset.value()));
	const result = await ruleset.verify(input);

	return result.data?.outcome;
}

describe('BlockLength', () => {
	const cases: [string, Build, unknown, string][] = [
		['lessThan above length', (v) => v.has.length.lessThan(4), 'abc', 'pass'],
		['lessThan same as length', (v) => v.has.length.lessThan(3), 'abc', 'fail'],
		['lessThan for empty string', (v) => v.has.length.lessThan(1), '', 'pass'],
		['equalTo same as length', (v) => v.has.length.equalTo(3), 'abc', 'pass'],
		['equalTo below length', (v) => v.has.length.equalTo(2), 'abc', 'fail'],
		['equalTo for arrays', (v) => v.has.length.equalTo(3), [7, 8, 9], 'pass'],
		['equalTo for empty string', (v) => v.has.length.equalTo(0), '', 'pass'],
		['greaterThan below length', (v) => v.has.length.greaterThan(2), 'abc', 'pass'],
		['greaterThan same as length', (v) => v.has.length.greaterThan(3), 'abc', 'fail'],
		['not equalTo same as length', (v) => v.has.not.length.equalTo(3), 'abc', 'fail'],
		['not equalTo below length', (v) => v.has.not.length.equalTo(2), 'abc', 'pass'],
		['lessThan for number', (v) => v.has.length.lessThan(9), 5, 'fail'],
		['equalTo for number', (v) => v.has.length.equalTo(5), 5, 'fail'],
		['greaterThan for number', (v) => v.has.length.greaterThan(3), 5, 'fail'],
		['lessThan for null', (v) => v.has.length.lessThan(1), null, 'fail']
	];

	it.each(cases)(`should check length with %s`, async (_name, build, input, expected) => {
		expect(await outcome(build, input)).toBe(expected);
	});
});

describe('Chained rules', () => {
	const cases: [string, Build, unknown, string][] = [
		['value after length', (v) => v.has.length.equalTo(3).and.is.equalTo('abc'), 'abc', 'pass'],
		['value after length', (v) => v.has.length.equalTo(3).and.is.equalTo(3), 'abc', 'fail'],
		['number after length', (v) => v.has.length.lessThan(5).and.is.greaterThan(1), 'abc', 'fail'],
		['length after length', (v) => v.has.length.greaterThan(2).and.has.length.lessThan(4), 'abc', 'pass'],
		['length after not', (v) => v.is.not.empty().and.has.length.lessThan(10), 'cheese', 'pass'],
		['long length after not', (v) => v.is.not.empty().and.has.length.lessThan(3), 'cheese', 'fail'],
		['value after not', (v) => v.is.not.empty().and.is.equalTo('abc'), 'abc', 'pass'],
		['not after not', (v) => v.is.not.empty().and.not.is.equalTo('abc'), 'abc', 'fail'],
		['not before and', (v) => v.is.not.empty().and.is.equalTo(''), '', 'fail']
	];

	it.each(cases)(`should check %s`, async (_name, build, input, expected) => {
		expect(await outcome(build, input)).toBe(expected);
	});
});

describe('matcherTarget', () => {
	it(`should return undefined when value doesn't have the target property`, () => {
		expect(matcherTarget(new Tracer({targetPropName: 'length'}), 5)).toBeUndefined();
	});

	it(`should return value when there is no target property`, () => {
		expect(matcherTarget(new Tracer(), 5)).toBe(5);
	});
});
