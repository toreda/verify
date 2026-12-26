import {Levels, Log} from '@toreda/log';
import {Schema, schemaError} from '../../../src';
import {isSchemaVerified} from '../../../src/is/schema/verified';
import {schemaVerifiedMk} from '../../../src/schema/verified/mk';
import {transformVerified} from '../../../src/transform/verified';
import {transformVerifiedField} from '../../../src/transform/verified/field';

const EMPTY_STRING = '';

describe('transformVerifiedField', () => {
	let base: Log;

	beforeAll(() => {
		base = new Log({globalLevel: Levels.NONE});
	});

	function verified(entries: [string, unknown][]): Map<string, unknown> {
		const map = schemaVerifiedMk();
		for (const [key, value] of entries) {
			map.set(key, value);
		}

		return map;
	}

	describe('Values', () => {
		it.each([['str'], [0], [14], [true], [false], [null], [undefined], [10n]])(
			`should return primitive value %p as-is`,
			async (value) => {
				const result = await transformVerifiedField('a', value, base);

				expect(result.errorCode()).toBe(EMPTY_STRING);
				expect(result.ok()).toBe(true);
				expect(result.data).toBe(value);
			}
		);

		it(`should return object values as-is without copying`, async () => {
			const value = {k: [1, 2]};

			const result = await transformVerifiedField('a', value, base);

			expect(result.data).toBe(value);
		});

		it(`should return a Map field value as-is`, async () => {
			const value = new Map<unknown, unknown>([[1, 'x']]);

			const result = await transformVerifiedField('a', value, base);

			expect(result.ok()).toBe(true);
			expect(result.data).toBe(value);
		});

		it(`should return a Set field value as-is`, async () => {
			const value = new Set([1]);

			const result = await transformVerifiedField('a', value, base);

			expect(result.data).toBe(value);
		});
	});

	describe('Arrays', () => {
		it(`should copy arrays`, async () => {
			const value = [1, 'a', null, undefined];

			const result = await transformVerifiedField('a', value, base);

			expect(result.ok()).toBe(true);
			expect(result.data).toStrictEqual(value);
			expect(result.data).not.toBe(value);
		});

		it(`should transform verified schema output inside nested arrays`, async () => {
			const value = [[verified([['n', 1]])], [verified([['n', 2]])]];

			const result = await transformVerifiedField('a', value, base);

			expect(result.data).toStrictEqual([[{n: 1}], [{n: 2}]]);
		});

		it(`should fail with code and path when an array contains itself`, async () => {
			const value: unknown[] = [1, [2]];
			(value[1] as unknown[]).push(value);

			const result = await transformVerifiedField('a', value, base);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe(schemaError('circular_reference', 'a[1][1]'));
			expect(result.data).toBeNull();
		});

		it(`should not fail when the same array appears more than once without a cycle`, async () => {
			const shared = [1];

			const result = await transformVerifiedField('a', [shared, shared], base);

			expect(result.ok()).toBe(true);
			expect(result.data).toStrictEqual([[1], [1]]);
		});
	});

	describe('Verified schema output', () => {
		it(`should transform verified schema output into an object`, async () => {
			const value = verified([
				['a', 1],
				['b', verified([['c', ['x']]])]
			]);

			const result = await transformVerifiedField('f', value, base);

			expect(result.ok()).toBe(true);
			expect(result.data).toStrictEqual({a: 1, b: {c: ['x']}});
		});

		it(`should set key '__proto__' as an own property`, async () => {
			const value = verified([
				['__proto__', {polluted: true}],
				['a', 1]
			]);

			const result = await transformVerifiedField<unknown, any>('f', value, base);

			expect(Object.keys(result.data)).toStrictEqual(['__proto__', 'a']);
			expect(Object.getPrototypeOf(result.data)).toBe(Object.prototype);
			expect(result.data.polluted).toBeUndefined();
		});

		it(`should fail with code and path when a nested field fails`, async () => {
			const cycle: unknown[] = [];
			cycle.push(cycle);
			const value = verified([['b', verified([['c', cycle]])]]);

			const result = await transformVerifiedField('f', value, base);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe(schemaError('circular_reference', 'f.b.c[0]'));
		});

		it(`should fail with code when verified schema output contains itself`, async () => {
			const value = verified([]);
			value.set('self', value);

			const result = await transformVerifiedField('f', value, base);

			expect(result.errorCode()).toBe(schemaError('circular_reference', 'f.self'));
		});
	});

	describe('Arguments', () => {
		it(`should fail with code instead of throwing when base is undefined`, async () => {
			const cycle: unknown[] = [];
			cycle.push(cycle);

			const result = await transformVerifiedField('a', cycle, undefined as any);

			expect(result.errorCode()).toBe(schemaError('circular_reference', 'a[0]'));
		});

		it(`should fail with code instead of throwing on an exception`, async () => {
			const value = verified([['a', 1]]);
			value.entries = (): any => {
				throw new Error('boom');
			};
			value[Symbol.iterator] = value.entries;

			const result = await transformVerifiedField('f', value, base);

			expect(result.ok()).toBe(false);
			expect(result.errorCode()).toBe(schemaError('exception', 'f', 'transformVerifiedField'));
		});
	});

	describe('transformVerified', () => {
		it(`should set key '__proto__' as an own property`, async () => {
			const result = await transformVerified<unknown, any>(
				verified([['__proto__', {polluted: true}]]),
				base
			);

			expect(Object.keys(result.data)).toStrictEqual(['__proto__']);
			expect(result.data.polluted).toBeUndefined();
		});
	});

	describe('Schema output', () => {
		const mk = (fields: any[], custom?: any): Schema<any, any, any> =>
			new Schema<any, any, any>({name: 'S', base: base, fields: fields, custom: custom});

		it(`should tag maps returned by schema.verify`, async () => {
			const result = await mk([{name: 'a', types: ['string']}]).verify({data: {a: 'x'}, base: base});

			expect(isSchemaVerified(result.data)).toBe(true);
			expect(isSchemaVerified(new Map())).toBe(false);
			expect(result.data).toStrictEqual(new Map([['a', 'x']]));
		});

		it(`should keep a Map value of an iterable field`, async () => {
			const value = new Map([[1, 'x']]);

			const result = await mk([{name: 'a', types: ['iterable']}]).verifyAndTransform({
				data: {a: value},
				base: base
			});

			expect(result.errorCode()).toBe(EMPTY_STRING);
			expect(result.data.a).toBe(value);
		});

		it(`should transform child schemas and arrays of child schemas into objects`, async () => {
			const child = mk([{name: 'n', types: ['number']}]);
			const schema = mk(
				[
					{name: 'one', types: ['child']},
					{name: 'many', types: ['child[]']}
				],
				{schemas: {child: child}}
			);

			const result = await schema.verifyAndTransform({
				data: {one: {n: 1}, many: [{n: 2}, {n: 3}]},
				base: base
			});

			expect(result.errorCode()).toBe(EMPTY_STRING);
			expect(result.data).toStrictEqual({one: {n: 1}, many: [{n: 2}, {n: 3}]});
		});
	});
});
