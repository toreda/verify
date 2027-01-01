import {Ruleset, Schema, resultOk} from '../../src/index';

const DRAFT_2020 = 'https://json-schema.org/draft/2020-12/schema';
const DRAFT_07 = 'http://json-schema.org/draft-07/schema#';

describe('Schema toJsonSchema', () => {
	it(`should describe built-in types, optional fields, and unknown keys`, () => {
		const schema = new Schema({
			name: 'User',
			fields: {
				id: 'string',
				age: 'uint?',
				score: 'number',
				count: 'int',
				active: 'boolean',
				email: 'email',
				site: 'url?',
				key: 'uuid',
				born: 'isodate',
				seen: 'isodatetime',
				nothing: 'null',
				any: 'object',
				list: 'array'
			}
		});
		const result = schema.toJsonSchema();

		expect(result.ok).toBe(true);
		expect(Object.isFrozen(result)).toBe(true);
		expect(result.data).toStrictEqual({
			$schema: DRAFT_2020,
			title: 'User',
			type: 'object',
			properties: {
				id: {type: 'string'},
				age: {type: 'integer', minimum: 0},
				score: {type: 'number'},
				count: {type: 'integer'},
				active: {type: 'boolean'},
				email: {type: 'string', format: 'email'},
				site: {type: 'string', format: 'uri'},
				key: {type: 'string', format: 'uuid'},
				born: {type: 'string', format: 'date'},
				seen: {type: 'string', format: 'date-time'},
				nothing: {type: 'null'},
				any: {type: 'object'},
				list: {type: 'array'}
			},
			required: [
				'id',
				'score',
				'count',
				'active',
				'email',
				'key',
				'born',
				'seen',
				'nothing',
				'any',
				'list'
			],
			additionalProperties: false
		});
	});

	it(`should describe unions and arrays`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {
				a: 'string | null',
				b: 'string[]',
				c: 'string[] | null[]',
				d: 'int | string[]?',
				e: ['string', 'undefined']
			}
		});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			a: {anyOf: [{type: 'string'}, {type: 'null'}]},
			b: {type: 'array', items: {type: 'string'}},
			c: {type: 'array', items: {anyOf: [{type: 'string'}, {type: 'null'}]}},
			d: {anyOf: [{type: 'integer'}, {type: 'array', items: {type: 'string'}}]},
			e: {type: 'string'}
		});
		expect(schema.toJsonSchema().data?.required).toStrictEqual(['a', 'b', 'c']);
	});

	it(`should allow unknown keys in input when the schema isn't strict`, () => {
		const schema = new Schema({name: 'S', strict: false, fields: {a: 'string'}});

		expect('additionalProperties' in (schema.toJsonSchema().data ?? {})).toBe(false);
		expect(schema.toJsonSchema({io: 'output'}).data?.additionalProperties).toBe(false);
	});

	it(`should leave out the title of a schema without a name`, () => {
		expect('title' in (new Schema({name: '', fields: {a: 'string'}}).toJsonSchema().data ?? {})).toBe(
			false
		);
	});

	it(`should describe default values, required in output only`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {
				role: {types: 'string?', defaultValue: 'member'},
				tags: {types: 'string[]?', defaultValue: ['a']},
				big: {types: 'bigint? | string', defaultValue: 'x'}
			}
		});
		const input = schema.toJsonSchema({unsupported: 'any'}).data;
		const output = schema.toJsonSchema({io: 'output', unsupported: 'any'}).data;

		expect(input?.properties).toStrictEqual({
			role: {type: 'string', default: 'member'},
			tags: {type: 'array', items: {type: 'string'}, default: ['a']},
			big: {anyOf: [{}, {type: 'string'}], default: 'x'}
		});
		expect('required' in (input ?? {})).toBe(false);
		expect(output?.required).toStrictEqual(['role', 'tags', 'big']);
	});

	it(`should leave out default values JSON can't hold`, () => {
		const schema = new Schema({
			name: 'S',
			fields: {at: {types: 'date? | string', defaultValue: new Date(0)}}
		});

		expect(schema.toJsonSchema({unsupported: 'any'}).data?.properties).toStrictEqual({
			at: {anyOf: [{}, {type: 'string'}]}
		});
	});

	it(`should describe enums, and custom types by their base type and rules`, () => {
		const text = new Ruleset<string>().value();
		const schema = new Schema({
			name: 'S',
			fields: {role: 'role', level: 'level[]', phone: 'phone', mobile: 'mobile?'},
			custom: {
				enums: {role: ['admin', 'member'], level: [1, 2, true]},
				types: {
					phone: {base: 'string', rules: [text.matches.pattern(/^\d+$/)]},
					mobile: {base: 'phone', rules: [text.has.length.lessThan(20)]}
				}
			}
		});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			role: {enum: ['admin', 'member']},
			level: {type: 'array', items: {enum: [1, 2, true]}},
			phone: {type: 'string', pattern: '^\\d+$'},
			mobile: {type: 'string', pattern: '^\\d+$', maxLength: 19}
		});
	});

	it(`should describe inline objects, records, and tuples`, () => {
		const schema = new Schema({
			name: 'S',
			strict: false,
			fields: {
				home: {types: 'object', fields: {zip: 'string', unit: 'int?'}},
				past: {types: 'object[]?', fields: {zip: 'string'}},
				scores: {types: 'object', values: 'uint'},
				labels: {types: 'object?', values: 'string | null'},
				point: {types: 'array', items: ['number', 'number', 'string?']},
				route: {types: 'array[]', items: ['int', 'int']}
			}
		});
		const home = {
			type: 'object',
			properties: {zip: {type: 'string'}, unit: {type: 'integer'}},
			required: ['zip']
		};

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			home: home,
			past: {
				type: 'array',
				items: {type: 'object', properties: {zip: {type: 'string'}}, required: ['zip']}
			},
			scores: {type: 'object', additionalProperties: {type: 'integer', minimum: 0}},
			labels: {type: 'object', additionalProperties: {anyOf: [{type: 'string'}, {type: 'null'}]}},
			point: {
				type: 'array',
				prefixItems: [{type: 'number'}, {type: 'number'}, {type: 'string'}],
				items: false,
				minItems: 2,
				maxItems: 3
			},
			route: {
				type: 'array',
				items: {
					type: 'array',
					prefixItems: [{type: 'integer'}, {type: 'integer'}],
					items: false,
					minItems: 2,
					maxItems: 2
				}
			}
		});
	});

	it(`should describe variants as one of their objects, with the discriminator`, () => {
		const saved = new Schema({name: 'Saved', fields: {token: 'string'}});
		const schema = new Schema({
			name: 'Order',
			fields: {
				pay: {
					types: 'object',
					discriminator: 'kind',
					variants: {
						card: {fields: {number: 'string', cvc: 'string?'}},
						saved: {schema: saved}
					}
				}
			}
		});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			pay: {
				oneOf: [
					{
						type: 'object',
						properties: {kind: {const: 'card'}, number: {type: 'string'}, cvc: {type: 'string'}},
						required: ['kind', 'number'],
						additionalProperties: false
					},
					{
						type: 'object',
						properties: {kind: {const: 'saved'}, token: {type: 'string'}},
						required: ['kind', 'token'],
						additionalProperties: false
					}
				]
			}
		});
	});

	it(`should put other schemas in definitions and refer to them`, () => {
		const address = new Schema({name: 'Address', fields: {zip: 'string'}});
		const other = new Schema({name: 'Address', fields: {city: 'string'}});
		const schema = new Schema({
			name: 'Person',
			fields: {
				home: 'address',
				past: 'address[]?',
				work: {types: 'object?', schema: address},
				away: {types: 'object?', schema: other}
			},
			custom: {schemas: {address: address}}
		});
		const data = schema.toJsonSchema().data;

		expect(data?.properties).toStrictEqual({
			home: {$ref: '#/$defs/Address'},
			past: {type: 'array', items: {$ref: '#/$defs/Address'}},
			work: {$ref: '#/$defs/Address'},
			away: {$ref: '#/$defs/Address_2'}
		});
		expect(data?.$defs).toStrictEqual({
			Address: {
				type: 'object',
				properties: {zip: {type: 'string'}},
				required: ['zip'],
				additionalProperties: false
			},
			Address_2: {
				type: 'object',
				properties: {city: {type: 'string'}},
				required: ['city'],
				additionalProperties: false
			}
		});
	});

	it(`should make definition names safe to use in a $ref`, () => {
		const child = new Schema({name: 'A/B C~', fields: {a: 'string'}});
		const schema = new Schema({name: 'S', fields: {c: {types: 'object', schema: child}}});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({c: {$ref: '#/$defs/A_B_C_'}});
	});

	it(`should refer to the schema itself for self`, () => {
		const node = new Schema({
			name: 'Node',
			fields: {
				label: 'string',
				kids: 'self[]?',
				next: 'self | null',
				meta: {types: 'object?', fields: {parent: 'self?'}}
			}
		});

		expect(node.toJsonSchema().data?.properties).toStrictEqual({
			label: {type: 'string'},
			kids: {type: 'array', items: {$ref: '#'}},
			next: {anyOf: [{$ref: '#'}, {type: 'null'}]},
			meta: {type: 'object', properties: {parent: {$ref: '#'}}, additionalProperties: false}
		});
	});

	it(`should refer to a nested schema's own definition for its self`, () => {
		const node = new Schema({name: 'Node', fields: {kids: 'self[]?'}});
		const tree = new Schema({name: 'Tree', fields: {root: 'node'}, custom: {schemas: {node: node}}});
		const data = tree.toJsonSchema().data;

		expect(data?.properties).toStrictEqual({root: {$ref: '#/$defs/Node'}});
		expect(data?.$defs).toStrictEqual({
			Node: {
				type: 'object',
				properties: {kids: {type: 'array', items: {$ref: '#/$defs/Node'}}},
				additionalProperties: false
			}
		});
	});

	describe('draft-07', () => {
		it(`should use draft-07 keywords for tuples and definitions`, () => {
			const child = new Schema({name: 'Child', fields: {a: 'string'}});
			const schema = new Schema({
				name: 'S',
				fields: {
					point: {types: 'array', items: ['int', 'int?']},
					child: {types: 'object?', schema: child, defaultValue: {a: 'x'}}
				}
			});

			expect(schema.toJsonSchema({target: 'draft-07'}).data).toStrictEqual({
				$schema: DRAFT_07,
				title: 'S',
				type: 'object',
				properties: {
					point: {
						type: 'array',
						items: [{type: 'integer'}, {type: 'integer'}],
						additionalItems: false,
						minItems: 1,
						maxItems: 2
					},
					child: {allOf: [{$ref: '#/definitions/Child'}], default: {a: 'x'}}
				},
				required: ['point'],
				additionalProperties: false,
				definitions: {
					Child: {
						type: 'object',
						properties: {a: {type: 'string'}},
						required: ['a'],
						additionalProperties: false
					}
				}
			});
		});
	});

	describe('unsupported parts', () => {
		it.each(['bigint', 'date', 'function', 'iterable', 'symbol', 'time'] as const)(
			`should fail for type %s, or accept any value for it`,
			(type) => {
				const schema = new Schema({name: 'S', fields: {a: 'string', b: type}});

				expect(schema.toJsonSchema().ok).toBe(false);
				expect(schema.toJsonSchema().data).toBeNull();
				expect(schema.toJsonSchema().errorCode).toBe(`schemas:S.b|json_schema_unsupported:${type}`);
				expect(schema.toJsonSchema({unsupported: 'any'}).data?.properties).toStrictEqual({
					a: {type: 'string'},
					b: {}
				});
			}
		);

		it(`should fail for a custom verifier`, () => {
			const schema = new Schema({
				name: 'S',
				fields: {slug: 'slug'},
				custom: {verifiers: {slug: (value: unknown) => resultOk(String(value))}}
			});

			expect(schema.toJsonSchema().errorCode).toBe(
				'schemas:S.slug|json_schema_unsupported:verifier:slug'
			);
			expect(schema.toJsonSchema({unsupported: 'any'}).data?.properties).toStrictEqual({slug: {}});
		});

		it(`should fail for a custom type with a base JSON can't hold, and a bigint enum`, () => {
			const schema = new Schema({
				name: 'S',
				fields: {a: 'big?', b: 'ids?'},
				custom: {types: {big: {base: 'bigint'}}, enums: {ids: [1n, 2n]}}
			});
			const onlyEnum = new Schema({name: 'S', fields: {b: 'ids'}, custom: {enums: {ids: [1n]}}});

			expect(schema.toJsonSchema().errorCode).toBe('schemas:S.a|json_schema_unsupported:bigint');
			expect(onlyEnum.toJsonSchema().errorCode).toBe('schemas:S.b|json_schema_unsupported:enum:ids');
		});

		it(`should fail for a field whose only type is undefined`, () => {
			const schema = new Schema({name: 'S', fields: {a: 'undefined'}});

			expect(schema.toJsonSchema().errorCode).toBe('schemas:S.a|json_schema_unsupported:undefined');
		});

		it(`should name nested parts in the error code`, () => {
			const child = new Schema({name: 'Child', fields: {when: 'date'}});
			const schema = new Schema({
				name: 'S',
				fields: {
					a: {types: 'object?', fields: {b: {types: 'array?', items: ['string', 'bigint']}}},
					c: {types: 'object?', schema: child}
				}
			});
			const nested = new Schema({name: 'S', fields: {c: {types: 'object?', schema: child}}});

			expect(schema.toJsonSchema().errorCode).toBe('schemas:S.a.b.[1]|json_schema_unsupported:bigint');
			expect(nested.toJsonSchema().errorCode).toBe('schemas:Child.when|json_schema_unsupported:date');
		});

		it(`should fail for the output of a transform, and describe its input`, () => {
			const schema = new Schema({
				name: 'Point',
				fields: {x: 'number', y: 'number'},
				transform: (data) => [data.x, data.y] as const
			});
			const parent = new Schema({name: 'S', fields: {p: {types: 'object', schema: schema}}});

			expect(schema.toJsonSchema().ok).toBe(true);
			expect(schema.toJsonSchema({io: 'output'}).errorCode).toBe(
				'schemas:Point|json_schema_unsupported:transform'
			);
			expect(parent.toJsonSchema({io: 'output'}).errorCode).toBe(
				'schemas:Point|json_schema_unsupported:transform'
			);
			expect(schema.toJsonSchema({io: 'output', unsupported: 'any'}).data).toStrictEqual({
				$schema: DRAFT_2020,
				title: 'Point'
			});
		});

		it(`should fail for a target or flag it doesn't know`, () => {
			const schema = new Schema({name: 'S', fields: {a: 'string'}});

			expect(schema.toJsonSchema({target: 'openapi-3.0' as never}).errorCode).toBe(
				'schemas:S|json_schema_unsupported:target:openapi-3.0'
			);
			expect(schema.toJsonSchema({target: 'toString' as never}).ok).toBe(false);
			expect(schema.toJsonSchema({unsupported: 'ignore' as never}).errorCode).toBe(
				'schemas:S|json_schema_bad_flag:unsupported'
			);
		});
	});

	it(`should describe rules and array rules, but not checks`, () => {
		const text = new Ruleset<string>().value();
		const list = new Ruleset<string[]>().value();
		const schema = new Schema({
			name: 'S',
			fields: {
				tags: {
					types: 'string[]',
					rules: [text.has.length.lessThan(5)],
					arrayRules: [list.has.length.lessThan(3)]
				}
			},
			checks: [{name: 'never', check: (): boolean => false}]
		});

		expect(schema.toJsonSchema().data?.properties).toStrictEqual({
			tags: {type: 'array', items: {type: 'string', maxLength: 4}, maxItems: 2}
		});
	});

	it(`should return a new document each call`, () => {
		const schema = new Schema({name: 'S', fields: {a: 'string'}});
		const first = schema.toJsonSchema().data;

		(first?.properties as Record<string, unknown>).a = {type: 'number'};
		expect(schema.toJsonSchema().data?.properties).toStrictEqual({a: {type: 'string'}});
	});

	it(`should keep a __proto__ field as a property`, () => {
		const schema = new Schema({name: 'S', fields: JSON.parse('{"__proto__": "string"}')});
		const properties = schema.toJsonSchema().data?.properties as object;

		expect(Object.keys(properties)).toStrictEqual(['__proto__']);
		expect(Object.getPrototypeOf(properties)).toBe(Object.prototype);
	});

	describe('Standard JSON Schema', () => {
		const schema = new Schema({
			name: 'S',
			fields: {a: 'string', role: {types: 'string?', defaultValue: 'x'}, big: 'bigint?'}
		});
		const plain = new Schema({
			name: 'S',
			fields: {a: 'string', role: {types: 'string?', defaultValue: 'x'}}
		});

		it(`should convert input and output for a target`, () => {
			const input = plain['~standard'].jsonSchema.input({target: 'draft-07'});
			const output = plain['~standard'].jsonSchema.output({target: 'draft-2020-12'});

			expect(input.$schema).toBe(DRAFT_07);
			expect(input.required).toStrictEqual(['a']);
			expect(output.$schema).toBe(DRAFT_2020);
			expect(output.required).toStrictEqual(['a', 'role']);
		});

		it(`should throw for what it can't convert`, () => {
			expect(() => schema['~standard'].jsonSchema.input({target: 'draft-2020-12'})).toThrow(
				`Schema 'S' can't be converted to JSON Schema: schemas:S.big|json_schema_unsupported:bigint`
			);
			expect(() => plain['~standard'].jsonSchema.input({target: 'openapi-3.0'})).toThrow(
				`json_schema_unsupported:target:openapi-3.0`
			);
			expect(() => plain['~standard'].jsonSchema.input(undefined as never)).not.toThrow();
		});

		it(`should take the unsupported flag as a library option`, () => {
			const input = schema['~standard'].jsonSchema.input({
				target: 'draft-2020-12',
				libraryOptions: {unsupported: 'any'}
			});

			expect((input.properties as Record<string, unknown>).big).toStrictEqual({});
		});

		it(`should keep the Standard Schema properties`, () => {
			expect(schema['~standard'].version).toBe(1);
			expect(schema['~standard'].vendor).toBe('@toreda/verify');
			expect(schema['~standard'].validate({a: 'x'})).toStrictEqual({value: {a: 'x', role: 'x'}});
		});
	});
});
