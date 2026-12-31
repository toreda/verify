import {isEven} from '../../src/is/even';
import {Ruleset} from '../../src/ruleset';
import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';
import {type RuleBuild, ruleCheck, ruleOutcome} from '../_util/rule/check';

type Case = [string, RuleBuild, unknown, string];

function isSlug(value: unknown): boolean {
	return typeof value === 'string' && /^[a-z]+(-[a-z]+)*$/.test(value);
}

describe('Satisfy rules', () => {
	const cases: Case[] = [
		['a value the predicate accepts', (v) => v.must.satisfy(isSlug), 'a-b', 'pass'],
		['a value the predicate rejects', (v) => v.must.satisfy(isSlug), 'A b', 'fail'],
		['a library predicate', (v) => v.must.satisfy(isEven), 4, 'pass'],
		['an inline predicate', (v) => v.must.satisfy((x: unknown) => x === 1), 1, 'pass'],
		['not with an accepted value', (v) => v.must.not.satisfy(isSlug), 'a-b', 'fail'],
		['not with a rejected value', (v) => v.must.not.satisfy(isSlug), 'A b', 'pass'],
		['a predicate returning undefined', (v) => v.must.satisfy(() => undefined), 1, 'error'],
		['not with a predicate returning undefined', (v) => v.must.not.satisfy(() => undefined), 1, 'error'],
		['a predicate returning a truthy non-boolean', (v) => v.must.satisfy(() => 1), 1, 'error'],
		['not with a predicate returning 0', (v) => v.must.not.satisfy(() => 0), 1, 'error'],
		['an async predicate', (v) => v.must.satisfy(async () => true), 1, 'error'],
		['not with an async predicate', (v) => v.must.not.satisfy(async () => false), 1, 'error'],
		[
			'a predicate that throws',
			(v) =>
				v.must.satisfy(() => {
					throw new Error('boom');
				}),
			1,
			'error'
		],
		[
			'not with a predicate that throws',
			(v) =>
				v.must.not.satisfy(() => {
					throw new Error('boom');
				}),
			1,
			'error'
		],
		['a predicate that is not a function', (v) => v.must.satisfy('x'), 1, 'fail'],
		['not with a predicate that is not a function', (v) => v.must.not.satisfy('x'), 1, 'fail'],
		['a missing predicate', (v) => v.must.satisfy(), 1, 'fail'],
		['and.must', (v) => v.is.type('string').and.must.satisfy(isSlug), 'a-b', 'pass'],
		['and.must with a rejected value', (v) => v.is.type('string').and.must.satisfy(isSlug), 'A', 'fail'],
		['and.must.not', (v) => v.is.type('string').and.must.not.satisfy(isSlug), 'A', 'pass'],
		['and.not.must', (v) => v.is.type('string').and.not.must.satisfy(isSlug), 'a', 'fail'],
		['or.must, left side passes', (v) => v.is.equalTo('').or.must.satisfy(isSlug), '', 'pass'],
		['or.must, right side passes', (v) => v.is.equalTo('').or.must.satisfy(isSlug), 'a-b', 'pass'],
		['or.must, neither side', (v) => v.is.equalTo('').or.must.satisfy(isSlug), 'A', 'fail'],
		['and.must.be', (v) => v.is.an.int().and.must.be.greaterThan(0), 1, 'pass']
	];

	it.each(cases)(`should check %s`, (_name, build, input, expected) => {
		expect(ruleOutcome(build, input)).toBe(expected);
	});

	it(`should pass the value being verified to the predicate, whatever its type`, () => {
		const seen: unknown[] = [];
		const ruleset = new Ruleset<string>();
		ruleset.add(
			ruleset.value().must.satisfy((value) => {
				seen.push(value);
				return true;
			})
		);

		ruleset.verify('a');
		ruleset.verify(5);
		expect(seen).toEqual(['a', 5]);
	});

	it(`should fail the ruleset with rules_error when the predicate errors`, () => {
		// TypeScript rejects async predicates. JavaScript callers can still pass one.
		const ruleset = new Ruleset();
		ruleset.add(ruleset.value().must.not.satisfy((async () => false) as any));
		const result = ruleset.verify(1);

		expect(result.ok).toBe(false);
		expect(result.errorCode).toBe('rules_error');
	});

	it(`should name the predicate in failure messages`, () => {
		expect(ruleCheck((v) => v.must.satisfy(isSlug), 'A').failedMatchers).toEqual([
			'value (A) must satisfy isSlug'
		]);
		expect(ruleCheck((v) => v.must.satisfy(isSlug, 'a slug'), 'A').failedMatchers).toEqual([
			'value (A) must satisfy a slug'
		]);
		expect(
			ruleCheck((v) => v.must.not.satisfy((x: unknown) => x === 'admin', 'reserved'), 'admin')
				.failedMatchers
		).toEqual(['value (admin) must not satisfy reserved']);
		expect(ruleCheck((v) => v.must.satisfy(() => false), 'A').failedMatchers).toEqual([
			'value (A) must satisfy'
		]);
		expect(ruleCheck((v) => v.is.type('string').and.must.satisfy(isSlug), 'A').failedMatchers).toEqual([
			'value (A) must satisfy isSlug'
		]);
	});

	it(`should say why the predicate errored`, () => {
		const cases: [RuleBuild, string][] = [
			[
				(v) => v.must.satisfy(async () => true, 'asyncFn'),
				'value (1) must satisfy asyncFn (error: predicate returned a promise, but predicates must be synchronous)'
			],
			[
				(v) => v.must.not.satisfy(() => undefined, 'noReturn'),
				'value (1) must not satisfy noReturn (error: predicate returned undefined instead of a boolean)'
			],
			[
				(v) => v.must.satisfy(() => 'yes', 'str'),
				'value (1) must satisfy str (error: predicate returned string instead of a boolean)'
			],
			[
				(v) =>
					v.must.satisfy(function lookup() {
						throw new Error('table missing');
					}),
				'value (1) must satisfy lookup (error: table missing)'
			]
		];

		for (const [build, message] of cases) {
			expect(ruleCheck(build, 1).failedMatchers).toEqual([message]);
		}
	});

	it(`should say why the predicate errored in schema error codes`, () => {
		const value = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'Post',
			fields: {slug: {types: 'string', rules: [value.must.satisfy((() => undefined) as any, 'isSlug')]}}
		});

		expect(schema.verify({slug: 'a'}).errorCode).toBe(
			schemaError(
				'ruleset_fail:[Post.slug must satisfy isSlug (error: predicate returned undefined instead of a boolean)]',
				'Post.slug'
			)
		);
	});

	it(`should work in schema field rules`, () => {
		const value = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'Post',
			fields: {slug: {types: 'string', rules: [value.must.satisfy(isSlug)]}}
		});

		expect(schema.verify({slug: 'a-b'}).ok).toBe(true);
		expect(schema.verify({slug: 'A b'}).errorCode).toBe(
			schemaError('ruleset_fail:[Post.slug must satisfy isSlug]', 'Post.slug')
		);
	});
});
