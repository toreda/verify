import {type LogLike} from '@toreda/shared-types';
import {mockLog} from '../_util/log';
import {Schema, schemaError} from '../../src';
import {schemaVerifiedMk} from '../../src/schema/verified/mk';
import {Tracer} from '../../src/tracer';
import {transformVerified} from '../../src/transform/verified';

const EMPTY_OBJECT = {};
const EMPTY_STRING = '';

describe('transformVerified', () => {
	let base: LogLike;
	let input: Map<string, any>;

	beforeAll(() => {
		base = mockLog();
	});

	beforeEach(() => {
		input = new Map<string, any>();
	});

	describe('Input Validation', () => {
		it(`should fail with code when input arg is undefined`, async () => {
			const result = await transformVerified(undefined as any, base);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('missing_argument', 'transformVerified', 'input'));
		});

		it(`should fail with code when input arg is null`, async () => {
			const result = await transformVerified(null as any, base);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('missing_argument', 'transformVerified', 'input'));
		});

		it(`should fail with code when base arg is undefined`, async () => {
			const result = await transformVerified(input, undefined as any);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('missing_argument', 'transformVerified', 'base'));
		});

		it(`should fail with code when base arg is null`, async () => {
			const result = await transformVerified(input, null as any);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('missing_argument', 'transformVerified', 'base'));
		});

		it.each([
			['a plain object', {a: 1}],
			['a string', 'ab'],
			['an empty string', ''],
			['an array of pairs', [['a', 1]]],
			['a set of pairs', new Set([['a', 1]])],
			['a number', 0]
		])(`should fail with code when input arg is %s`, async (_label, value) => {
			const result = await transformVerified(value as any, base);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('nonmap_argument', 'transformVerified', 'input'));
			expect(result.data).toBeNull();
		});

		it.each([
			['a number', 5],
			['a symbol', Symbol('s')]
		])(`should fail with code when a key is %s`, async (_label, key) => {
			const result = await transformVerified(
				new Map<any, any>([[key, 1]]),
				base,
				new Tracer().child('S')
			);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('nonstring_field_name', 'S'));
		});
	});

	describe('Output Transformation', () => {
		it(`should return an empty object when input map is empty`, async () => {
			expect(input.size).toBe(0);
			const result = await transformVerified(input, base);

			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
			expect(result.data).toStrictEqual(EMPTY_OBJECT);
		});

		it(`should transform map into an object`, async () => {
			const a = 'ff331971';
			const b = 'f9881763';
			const c = ['ca084811', 'g4890000'];
			const d = {
				ab3: 'string97149714',
				ab4: 'string32321111'
			};

			input.set('a', a);
			input.set('b', b);
			input.set('c', c);
			input.set('d', d);

			const result = await transformVerified(input, base);
			expect(result.errorCode).toBe(EMPTY_STRING);
			expect(result.ok).toBe(true);
			expect(result.data).toEqual({
				a: a,
				b: b,
				c: c,
				d: d
			});
		});

		it(`should transform input which is not tagged as verified schema output`, async () => {
			const result = await transformVerified(new Map([['a', 1]]), base);

			expect(result.data).toStrictEqual({a: 1});
		});

		it(`should transform nested maps tagged as verified schema output`, async () => {
			const child = schemaVerifiedMk();
			child.set('n', 1);
			input.set('child', child);
			input.set('children', [child]);

			const result = await transformVerified(input, base);

			expect(result.data).toStrictEqual({child: {n: 1}, children: [{n: 1}]});
		});

		it(`should return nested maps which are not tagged as-is`, async () => {
			const value = new Map([[1, 'x']]);
			input.set('a', value);

			const result = await transformVerified<unknown, any>(input, base);

			expect(result.data.a).toBe(value);
		});
	});

	describe('Errors', () => {
		let cycle: unknown[];

		beforeEach(() => {
			cycle = [];
			cycle.push(cycle);
		});

		it(`should fail with code and field path when a field fails`, async () => {
			input.set('ok', 1);
			input.set('a', cycle);

			const result = await transformVerified(input, base);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('circular_reference', 'a[0]'));
			expect(result.data).toBeNull();
		});

		it(`should start error paths with the tracer path`, async () => {
			input.set('a', cycle);

			const result = await transformVerified(input, base, new Tracer().child('S'));

			expect(result.errorCode).toBe(schemaError('circular_reference', 'S.a[0]'));
		});

		it(`should log a failed field once`, async () => {
			input.set('a', cycle);
			const spy = jest.spyOn(base, 'error');
			// base is shared, so clear calls made by earlier tests.
			spy.mockClear();

			await transformVerified(input, base);

			expect(spy).toHaveBeenCalledTimes(1);
			spy.mockRestore();
		});

		it(`should fail with a code which doesn't include the exception message`, async () => {
			input.set('a', 1);
			(input as any)[Symbol.iterator] = (): never => {
				throw new Error('boom');
			};
			const spy = jest.spyOn(base, 'error');
			// base is shared, so clear calls made by earlier tests.
			spy.mockClear();

			const result = await transformVerified(input, base);

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('exception', 'transformVerified'));
			expect(spy).toHaveBeenCalledWith(expect.stringContaining('boom'));
			spy.mockRestore();
		});

		it(`should include the schema path in transform errors from verifyAndTransform`, async () => {
			const schema = new Schema<any, any, any>({
				name: 'S',
				base: base,
				fields: [{name: 'a', types: ['iterable']}]
			});

			const result = await schema.verifyAndTransform({data: {a: cycle}, base: base});

			expect(result.ok).toBe(false);
			expect(result.errorCode).toBe(schemaError('circular_reference', 'S.a[0]'));
		});
	});
});
