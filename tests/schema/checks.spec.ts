import {type LogLike} from '@toreda/shared-types';
import {Schema, type Infer, type SchemaInit, type UInt} from '../../src/index';
import {mockLog} from '../_util/log';

describe('Schema checks', () => {
	const errors = (result: {ok: boolean; errors?: readonly {path: readonly unknown[]; message: string}[]}) =>
		(result.errors ?? []).map((error) => [error.path, error.message]);

	const signup = new Schema({
		name: 'Signup',
		fields: {password: 'string', confirm: 'string', min: 'uint?', max: 'uint?'},
		checks: [
			{
				name: 'passwords_match',
				path: ['confirm'],
				message: 'Passwords must match',
				check: (data) => data.password === data.confirm
			},
			{
				name: 'range',
				check: (data) => data.min === undefined || data.max === undefined || data.min <= data.max
			}
		]
	});

	it(`should pass when every check passes`, () => {
		const result = signup.verify({password: 'a', confirm: 'a', min: 1, max: 2});

		expect(result.ok).toBe(true);
		expect(result.data).toStrictEqual({password: 'a', confirm: 'a', min: 1, max: 2});
	});

	it(`should not change the schema's type`, () => {
		const data: Infer<typeof signup> = {password: 'a', confirm: 'a'};
		const min: UInt | undefined = data.min;

		expect(min).toBeUndefined();
	});

	it(`should fail with the check's name, path, and message`, () => {
		const result = signup.verify({password: 'a', confirm: 'b'});

		expect(result.ok).toBe(false);
		expect(result.errorCode).toBe('schemas:Signup.confirm|check_failed:passwords_match');
		expect(result.ok ? null : result.path).toStrictEqual(['confirm']);
		expect(errors(result)).toStrictEqual([[['confirm'], 'Passwords must match']]);
	});

	it(`should report at the object, with a default message, without a path or message`, () => {
		const result = signup.verify({password: 'a', confirm: 'a', min: 5, max: 2});

		expect(result.errorCode).toBe('schemas:Signup|check_failed:range');
		expect(errors(result)).toStrictEqual([[[], 'Invalid range']]);
	});

	it(`should run every check and return every failure`, () => {
		const result = signup.verify({password: 'a', confirm: 'b', min: 5, max: 2});

		expect(errors(result)).toStrictEqual([
			[['confirm'], 'Passwords must match'],
			[[], 'Invalid range']
		]);
	});

	it(`should not run checks when a field fails`, () => {
		let calls = 0;
		const schema = new Schema({
			name: 'S',
			fields: {a: 'string', b: 'string'},
			checks: [{name: 'counted', check: () => ++calls > 0}]
		});

		expect(errors(schema.verify({a: 1, b: 'x'}))).toStrictEqual([
			[['a'], 'Expected a string, received an integer']
		]);
		expect(errors(schema.verify({a: 'x', b: 'x', c: 1})).length).toBe(1);
		expect(calls).toBe(0);
		expect(schema.verify({a: 'x', b: 'x'}).ok).toBe(true);
		expect(calls).toBe(1);
	});

	it(`should give checks the verified fields, with defaults`, () => {
		let seen: unknown;
		const schema = new Schema({
			name: 'S',
			strict: false,
			fields: {role: {types: 'string?', defaultValue: 'member'}},
			checks: [
				{
					name: 'see',
					check: (data) => {
						seen = data;
						return true;
					}
				}
			]
		});

		schema.verify({extra: 1});
		expect(seen).toStrictEqual({role: 'member'});
	});

	it(`should run checks before transform`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {a: 'int', b: 'int'},
			checks: [{name: 'ordered', check: (data) => data.a <= data.b}],
			transform: (data) => [data.a, data.b] as const
		});

		expect(schema.verify({a: 1, b: 2}).data).toStrictEqual([1, 2]);
		expect(schema.verify({a: 2, b: 1}).errorCode).toBe('schemas:S|check_failed:ordered');
	});

	it(`should stop at the first failed check when allErrors is false, and at maxErrors`, () => {
		const checks = [
			{name: 'one', check: (): boolean => false},
			{name: 'two', check: (): boolean => false},
			{name: 'three', check: (): boolean => false}
		];
		const first = new Schema({name: 'S', allErrors: false, fields: {a: 'string'}, checks: checks});
		const limited = new Schema({name: 'S', maxErrors: 2, fields: {a: 'string'}, checks: checks});
		const result = limited.verify({a: 'x'});

		expect(errors(first.verify({a: 'x'})).length).toBe(1);
		expect(errors(result).length).toBe(2);
		expect(result.ok ? null : result.truncated).toBe(true);
	});

	it(`should report through Standard Schema`, () => {
		expect(signup['~standard'].validate({password: 'a', confirm: 'b'})).toStrictEqual({
			issues: [{message: 'Passwords must match', path: ['confirm']}]
		});
	});

	describe('nested schemas', () => {
		const range = new Schema({
			name: 'Range',
			fields: {from: 'int', to: 'int'},
			checks: [
				{
					name: 'ordered',
					path: ['to'],
					message: 'Must not be before from',
					check: (d) => d.from <= d.to
				}
			]
		});
		const parent = new Schema({
			name: 'Report',
			fields: {
				named: 'range?',
				given: {types: 'object[]?', schema: range},
				pay: {types: 'object?', discriminator: 'kind', variants: {span: {schema: range}}}
			},
			custom: {schemas: {range: range}}
		});

		it(`should run a nested schema's checks, with paths from the root`, () => {
			const result = parent.verify({
				named: {from: 2, to: 1},
				given: [
					{from: 0, to: 1},
					{from: 5, to: 1}
				]
			});

			expect(errors(result)).toStrictEqual([
				[['named', 'to'], 'Must not be before from'],
				[['given', 1, 'to'], 'Must not be before from']
			]);
			expect(result.errorCode).toBe('schemas:Report.named.to|check_failed:ordered');
		});

		it(`should run a variant schema's checks`, () => {
			expect(errors(parent.verify({pay: {kind: 'span', from: 2, to: 1}}))).toStrictEqual([
				[['pay', 'to'], 'Must not be before from']
			]);
		});

		it(`should run checks for self values`, () => {
			const node = new Schema({
				name: 'Node',
				fields: {min: 'int', max: 'int', kids: 'self[]?'},
				checks: [{name: 'ordered', check: (data) => data.min <= data.max}]
			});
			const result = node.verify({
				min: 0,
				max: 1,
				kids: [
					{min: 0, max: 1},
					{min: 3, max: 1}
				]
			});

			expect(errors(result)).toStrictEqual([[['kids', 1], 'Invalid ordered']]);
		});
	});

	describe('checks that misbehave', () => {
		const mk = (check: () => unknown, log?: LogLike) =>
			new Schema({
				name: 'S',
				fields: {a: 'string'},
				log: log,
				checks: [{name: 'odd', path: ['a'], message: 'custom', check: check as () => boolean}]
			});

		it(`should fail for a check that throws, and log it`, () => {
			const log = mockLog();
			const schema = mk(() => {
				throw new Error('boom');
			}, log);
			const result = schema.verify({a: 'x'});

			expect(result.errorCode).toBe('schemas:S.a:check:odd|exception');
			expect(errors(result)).toStrictEqual([[['a'], 'Could not be verified']]);
			expect(log.error).toHaveBeenCalledTimes(1);
		});

		it(`should fail for an async check`, () => {
			const result = mk(async () => true).verify({a: 'x'});

			expect(result.errorCode).toBe('schemas:S.a|check_async:odd');
			expect(errors(result)).toStrictEqual([[['a'], 'Could not be verified']]);
		});

		it.each([undefined, null, 1, 'true', {}])(`should fail for a check that returns %p`, (value) => {
			expect(mk(() => value).verify({a: 'x'}).errorCode).toBe('schemas:S.a|check_bad_result:odd');
		});

		it(`should run later checks after one throws`, () => {
			const schema = new Schema({
				name: 'S',
				fields: {a: 'string'},
				checks: [
					{
						name: 'throws',
						check: (): boolean => {
							throw new Error('boom');
						}
					},
					{name: 'fails', check: (): boolean => false}
				]
			});

			expect(errors(schema.verify({a: 'x'})).length).toBe(2);
		});
	});

	describe('construction', () => {
		const cases: [string, unknown, string][] = [
			[
				'checks that are not a list',
				{name: 'x', check: () => true},
				`Schema 'S' checks must be a list of checks.`
			],
			['a check that is not an object', [() => true], `Schema 'S' check 0 must be an object`],
			['a check without a name', [{check: () => true}], `Schema 'S' check 0 has no name.`],
			[
				'a check with an empty name',
				[{name: '', check: () => true}],
				`Schema 'S' check 0 has no name.`
			],
			['a check without a function', [{name: 'x'}], `Schema 'S' check 0 'x' has no check function.`],
			['a path that is not a list', [{name: 'x', check: () => true, path: 'a'}], `path must be a list`],
			['a path with other values', [{name: 'x', check: () => true, path: [{}]}], `path must be a list`],
			[
				'a message that is not a string',
				[{name: 'x', check: () => true, message: 5}],
				`message must be a string`
			],
			[
				'an unknown option',
				[
					{name: 'ok', check: () => true},
					{name: 'x', check: () => true, field: 'a'}
				],
				`Schema 'S' check 1 has unknown option 'field'. A check has 'name', 'check', 'path', and 'message'.`
			]
		];

		it.each(cases)(`should throw for %s`, (_name, checks, message) => {
			const init = {name: 'S', fields: {a: 'string'}, checks: checks};

			expect(() => new Schema(init as unknown as SchemaInit)).toThrow(message);
			expect(Schema.create(init as unknown as SchemaInit).ok).toBe(false);
		});

		it(`should accept no checks and an empty list`, () => {
			expect(new Schema({name: 'S', fields: {a: 'string'}, checks: []}).verify({a: 'x'}).ok).toBe(true);
			expect(new Schema({name: 'S', fields: {a: 'string'}}).verify({a: 'x'}).ok).toBe(true);
		});

		it(`should not change when the list it was given changes`, () => {
			const checks = [{name: 'one', check: (): boolean => true}];
			const schema = new Schema({name: 'S', fields: {a: 'string'}, checks: checks});

			checks.push({name: 'two', check: (): boolean => false});
			expect(schema.verify({a: 'x'}).ok).toBe(true);
		});

		it(`should type the check's data by the fields`, () => {
			new Schema({
				name: 'S',
				fields: {a: 'string', n: 'int?'},
				checks: [
					{
						name: 'typed',
						check: (data) => {
							const a: string = data.a;
							const n: number | undefined = data.n;
							// @ts-expect-error - only the schema's fields exist.
							void data.missing;
							return a !== '' || n === 1;
						}
					}
				]
			});
		});
	});
});
