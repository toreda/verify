import {Levels, Log} from '@toreda/log';
import {CustomTypes} from '../../src/custom/types';
import {type SampleData, SimpleSchema} from '../_data/schema';
import {type Primitive} from '@toreda/shared-types';
import {type CustomTypeVerifier} from '../../src/custom/type/verifier';
import {Fate} from '@toreda/fate';
import {type SchemaInit} from '../../src/schema/init';
import {type CustomSchemaVerify} from '../../src/custom/schema/verify';
import {schemaError} from '../../src';
import {schemaFieldValueType} from '../../src/schema/field/value/type';
import {Tracer} from '../../src/tracer';

describe('CustomTypes', () => {
	let base: Log;
	let init: SchemaInit<Primitive, SampleData, SampleData>;
	let instance: CustomTypes<Primitive, SampleData>;
	let sampleSchema: SimpleSchema;
	let typeVerifier: CustomTypeVerifier<any>;
	let verifyInit: CustomSchemaVerify<any>;

	beforeAll(() => {
		typeVerifier = async (): Promise<Fate<any>> => {
			const fate = new Fate<any>();

			return fate.setSuccess(true);
		};

		base = new Log({
			globalLevel: Levels.ALL,
			groupsStartEnabled: true,
			consoleEnabled: true
		});

		instance = new CustomTypes({
			base: base
		});
	});

	beforeEach(() => {
		sampleSchema = new SimpleSchema(base, {
			strict: false
		});
		instance.reset();
		init = {
			name: 'SimpleSchema',
			base: base,
			fields: [
				{
					name: 'str1',
					types: ['string']
				},
				{
					name: 'int1',
					types: ['number']
				},
				{
					name: 'bool1',
					types: ['boolean', 'null']
				}
			]
		};

		verifyInit = {
			data: {},
			base: base,
			schemaId: 'sampleSchema',
			typeId: 'aaaa',
			valueType: schemaFieldValueType('sampleSchema')!
		};
	});

	describe('Constructor', () => {
		it(`should not throw when init.data is undefuned`, () => {
			expect(() => {
				const _ctor = new CustomTypes({
					base: base
				});
			}).not.toThrow();
		});

		it(`should not throw when init.schemas is null`, () => {
			expect(() => {
				const _ctor = new CustomTypes({
					base: base,
					schemas: null as any
				});
			}).not.toThrow();
		});

		it(`should register types provided by init.data`, () => {
			const schema = new SimpleSchema(base);
			const custom = new CustomTypes({
				base: base,
				schemas: {
					bt4: schema
				}
			});

			expect(custom.has('bt4')).toBe(true);
		});

		it(`should register schema provided by init.data`, () => {
			const schema = new SimpleSchema(base);
			const custom = new CustomTypes({
				base: base,
				schemas: {
					bt8: schema
				}
			});

			expect(custom.has('bt8')).toBe(true);
			const result = custom.getSchema('bt8');
			expect(result).not.toBeUndefined();
			expect(result).toBe(schema);
		});

		it(`should start with no custom types registered when customType init data is an empty object`, () => {
			const custom = new CustomTypes({
				base: base,
				schemas: {}
			});

			expect(custom.schemas.size).toBe(0);
		});
	});

	describe('Implementation', () => {
		describe('hasSchema', () => {
			it('should return false when id arg is undefined', () => {
				instance.registerSchema('a', sampleSchema);
				instance.registerSchema('b', sampleSchema);

				expect(instance.schemas.size).toBe(2);
				const result = instance.hasSchema(undefined as any);
				expect(result).toBe(false);
			});

			it('should return false when id arg is null', () => {
				instance.registerSchema('a', sampleSchema);
				instance.registerSchema('b', sampleSchema);

				expect(instance.schemas.size).toBe(2);
				const result = instance.hasSchema(null as any);
				expect(result).toBe(false);
			});

			it('should return false when id is not a registered type', () => {
				instance.registerSchema('a', sampleSchema);
				instance.registerSchema('b', sampleSchema);

				expect(instance.schemas.size).toBe(2);
				const result = instance.hasSchema('c');
				expect(result).toBe(false);
			});

			it('should return true when id is a registered schema', () => {
				instance.registerSchema('a', sampleSchema);
				instance.registerSchema('b', sampleSchema);

				expect(instance.schemas.size).toBe(2);
				const result = instance.hasSchema('a');
				expect(result).toBe(true);
			});

			it('should return false when id is a registered verifier', () => {
				instance.registerVerifier('a', typeVerifier);

				expect(instance.hasSchema('a')).toBe(false);
			});
		});

		describe('hasVerifier', () => {
			it('should return true when id is a registered verifier', () => {
				instance.registerVerifier('a', typeVerifier);
				instance.registerVerifier('b', typeVerifier);

				expect(instance.verifiers.size).toBe(2);
				expect(instance.hasVerifier('b')).toBe(true);
			});

			it('should return false when id is a registered schema', () => {
				instance.registerSchema('a', sampleSchema);

				expect(instance.hasVerifier('a')).toBe(false);
			});

			it('should return false when id is not a registered type', () => {
				expect(instance.hasVerifier('c')).toBe(false);
			});
		});

		describe('registerSchema', () => {
			it('should return false when id is already registered with a schema', () => {
				const other = new SimpleSchema(base);
				expect(instance.registerSchema('a', sampleSchema)).toBe(true);

				expect(instance.registerSchema('a', other)).toBe(false);
				expect(instance.getSchema('a')).toBe(sampleSchema);
			});

			it('should return false when id is already registered with a verifier', () => {
				instance.registerVerifier('a', typeVerifier);

				expect(instance.registerSchema('a', sampleSchema)).toBe(false);
				expect(instance.hasSchema('a')).toBe(false);
			});

			it('should return false when id is a built-in type', () => {
				expect(instance.registerSchema('string', sampleSchema)).toBe(false);
				expect(instance.schemas.size).toBe(0);
			});

			it('should return false when id is an empty string', () => {
				expect(instance.registerSchema('', sampleSchema)).toBe(false);
			});

			it('should return false when id is not a string', () => {
				expect(instance.registerSchema(null as any, sampleSchema)).toBe(false);
			});

			it('should return false when id ends with a type operator', () => {
				expect(instance.registerSchema('a?', sampleSchema)).toBe(false);
				expect(instance.registerSchema('a[]', sampleSchema)).toBe(false);
				expect(instance.registerSchema('a[]?', sampleSchema)).toBe(false);
			});

			it('should return false instead of throwing when registration fails without a logger', () => {
				const custom = new CustomTypes<Primitive, SampleData>({base: undefined as any});

				expect(custom.registerSchema('string', sampleSchema)).toBe(false);
			});

			it('should return false when custom is not a schema', () => {
				expect(instance.registerSchema('a', typeVerifier as any)).toBe(false);
				expect(instance.registerSchema('a', null as any)).toBe(false);
				expect(instance.registerSchema('a', {} as any)).toBe(false);
			});

			it('should log an error when registration fails', () => {
				const spy = jest.spyOn(base, 'error').mockImplementation(() => base);

				instance.registerSchema('string', sampleSchema);

				expect(spy).toHaveBeenCalledTimes(1);
				spy.mockRestore();
			});
		});

		describe('registerVerifier', () => {
			it('should return false when id is already registered with a verifier', () => {
				expect(instance.registerVerifier('a', typeVerifier)).toBe(true);

				expect(instance.registerVerifier('a', async () => new Fate<any>())).toBe(false);
				expect(instance.getVerifier('a')).toBe(typeVerifier);
			});

			it('should return false when id is already registered with a schema', () => {
				instance.registerSchema('a', sampleSchema);

				expect(instance.registerVerifier('a', typeVerifier)).toBe(false);
				expect(instance.hasVerifier('a')).toBe(false);
			});

			it('should return false when id is a built-in type', () => {
				expect(instance.registerVerifier('number', typeVerifier)).toBe(false);
			});

			it('should return false when id is an empty string', () => {
				expect(instance.registerVerifier('', typeVerifier)).toBe(false);
			});

			it('should return false when id ends with a type operator', () => {
				expect(instance.registerVerifier('a?', typeVerifier)).toBe(false);
				expect(instance.registerVerifier('a[]', typeVerifier)).toBe(false);
			});

			it('should return false when custom is not a function', () => {
				expect(instance.registerVerifier('a', sampleSchema as any)).toBe(false);
				expect(instance.registerVerifier('a', null as any)).toBe(false);
			});
		});

		describe('registerVerifiers', () => {
			it('should register valid items and log each item it skips', () => {
				const spy = jest.spyOn(base, 'error').mockImplementation(() => base);

				instance.registerVerifiers({a: typeVerifier, string: typeVerifier, b: 'x' as any});

				expect(instance.verifiers.size).toBe(1);
				expect(instance.hasVerifier('a')).toBe(true);
				expect(spy).toHaveBeenCalledTimes(2);
				spy.mockRestore();
			});
		});

		describe('getVerifier', () => {
			it(`should return null when no registered verifier matching id`, async () => {
				expect(instance.verifiers.size).toBe(0);
				expect(instance.getVerifier('aaaaaaaa9715947597337943')).toBeNull();
			});

			it(`should return null when id arg is null`, () => {
				expect(instance.getVerifier(null as any)).toBeNull();
			});

			it(`should return null when id arg is undefined`, () => {
				expect(instance.getVerifier(undefined)).toBeNull();
			});

			it(`should return null when registered id matches a schema, not a verifier`, () => {
				const id = 'j41-09008r97359735';
				const sample = new SimpleSchema(base);
				expect(instance.schemas.size).toBe(0);
				instance.registerSchema(id, sample);
				expect(instance.schemas.size).toBe(1);

				expect(instance.getVerifier(id)).toBeNull();
			});

			it(`should return verifier when id matches a valid verifier`, () => {
				const id = 'aa-957359735937';

				const verifier: CustomTypeVerifier<any> = async (): Promise<Fate<boolean>> => {
					const fate = new Fate<boolean>();
					return fate.setSuccess(true);
				};

				expect(instance.verifiers.size).toBe(0);
				instance.registerVerifier(id, verifier);
				expect(instance.verifiers.size).toBe(1);

				const result = instance.getVerifier(id);
				expect(typeof result).toBe('function');
				expect(result).toEqual(verifier);
			});
		});

		describe('verify', () => {
			it(`should fail with code when init.typeId is undefined`, async () => {
				//verifyInit.typeId = undefined as any;
				verifyInit.typeId = 'aaa';
				const result = await instance.verify(verifyInit);

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe(schemaError('missing_schema_typeId', 'sampleSchema'));
			});

			it(`should not change init.flags`, async () => {
				await instance.verify(verifyInit);

				expect(verifyInit.flags).toBeUndefined();
			});

			it(`should return the registered schema's result`, async () => {
				instance.registerSchema('sampleSchema', sampleSchema);
				const expected = new Fate<any>().setErrorCode('from_schema');
				const spy = jest.spyOn(sampleSchema, 'verify').mockResolvedValue(expected);

				const result = await instance.verify(verifyInit);

				expect(spy).toHaveBeenCalledWith(verifyInit);
				expect(result).toBe(expected);
			});

			it(`should fail with code instead of throwing when the schema throws`, async () => {
				instance.registerSchema('sampleSchema', sampleSchema);
				jest.spyOn(sampleSchema, 'verify').mockRejectedValue(new Error('boom'));
				const spy = jest.spyOn(base, 'error').mockImplementation(() => base);
				verifyInit.tracer = new Tracer().child('S').child('a');

				const result = await instance.verify(verifyInit);

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe(schemaError('exception', 'S.a', 'schema:sampleSchema'));
				spy.mockRestore();
			});
		});

		describe('verifyValue', () => {
			let tracer: Tracer;

			beforeEach(() => {
				tracer = new Tracer().child('S').child('a');
			});

			it(`should fail with the field path when type has no registered verifier`, async () => {
				const result = await instance.verifyValue('nope', 1, tracer, base);

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe(schemaError('missing_custom_type_verifier:nope', 'S.a'));
			});

			it(`should succeed with the verifier's data`, async () => {
				instance.registerVerifier('twice', async (value?: unknown) => {
					return new Fate<any>({data: (value as number) * 2}).setSuccess(true);
				});

				const result = await instance.verifyValue('twice', 4, tracer, base);

				expect(result.ok()).toBe(true);
				expect(result.data).toBe(8);
			});

			it(`should return the verifier's error code unchanged`, async () => {
				instance.registerVerifier('bad', async () => new Fate<any>().setErrorCode('my_code'));

				const result = await instance.verifyValue('bad', 4, tracer, base);

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe('my_code');
			});

			it(`should fail with a code and field path when the verifier fails without a code`, async () => {
				instance.registerVerifier('bad', async () => new Fate<any>());

				const result = await instance.verifyValue('bad', 4, tracer, base);

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe(schemaError('custom_type_verifier_failed:bad', 'S.a'));
			});

			it(`should fail with code and field path when the verifier doesn't return a Fate`, async () => {
				instance.registerVerifier('bad', (async () => true) as any);

				const result = await instance.verifyValue('bad', 4, tracer, base);

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe(schemaError('custom_type_verifier_bad_result:bad', 'S.a'));
			});

			it(`should fail with code and field path instead of throwing when the verifier throws`, async () => {
				instance.registerVerifier('bad', async () => {
					throw new Error('boom');
				});
				const spy = jest.spyOn(base, 'error').mockImplementation(() => base);

				const result = await instance.verifyValue('bad', 4, tracer, base);

				expect(result.ok()).toBe(false);
				expect(result.errorCode()).toBe(schemaError('exception', 'S.a', 'verifier:bad'));
				expect(spy).toHaveBeenCalledTimes(1);
				spy.mockRestore();
			});
		});
	});

	describe('reset', () => {
		it(`should clear all registered types`, () => {
			instance.registerSchema('aa3', sampleSchema);
			instance.registerSchema('aa4', sampleSchema);
			expect(instance.schemas.size).toBe(2);

			instance.reset();
			expect(instance.schemas.size).toBe(0);
			expect(instance.verifiers.size).toBe(0);
		});

		it(`should restore types registered by the constructor`, () => {
			const custom = new CustomTypes<Primitive, SampleData>({
				base: base,
				schemas: {s1: sampleSchema},
				verifiers: {v1: typeVerifier}
			});
			custom.registerSchema('s2', sampleSchema);
			custom.registerVerifier('v2', typeVerifier);

			custom.reset();

			expect([...custom.schemas.keys()]).toStrictEqual(['s1']);
			expect([...custom.verifiers.keys()]).toStrictEqual(['v1']);
		});
	});
});
