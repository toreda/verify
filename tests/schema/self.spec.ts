import {Schema} from '../../src/schema';
import {schemaError} from '../../src/schema/error';

type Errors = {errors?: readonly {errorCode: string; message: string; path: readonly unknown[]}[]};

function errorsOf(result: unknown): [string, readonly unknown[]][] {
	return ((result as Errors).errors ?? []).map((error) => [error.message, error.path]);
}

function chain(depth: number): Record<string, unknown> {
	let node: Record<string, unknown> = {label: 'leaf'};
	for (let i = 0; i < depth; i++) {
		node = {label: 'x', kids: [node]};
	}
	return node;
}

describe('Type name self', () => {
	const node = new Schema({name: 'Node', fields: {label: 'string', kids: 'self[]?'}});

	it(`should verify a tree and return new objects at every level`, () => {
		const input = {
			label: 'a',
			kids: [
				{label: 'b', kids: [{label: 'c'}]},
				{label: 'd', kids: []}
			]
		};
		const result = node.verify(input);

		expect(result.ok).toBe(true);
		expect(result.data).toStrictEqual(input);
		expect(result.data).not.toBe(input);
		expect(result.data?.kids?.[0]).not.toBe(input.kids[0]);
	});

	it(`should report nested errors with their full path`, () => {
		const result = node.verify({label: 'a', kids: [{label: 'b', kids: [{label: 'c'}, {label: 5}]}]});

		expect(errorsOf(result)).toEqual([
			['Expected a string, received an integer', ['kids', 0, 'kids', 1, 'label']]
		]);
		expect(result.errorCode).toBe(
			schemaError('field_does_not_support_value_type:number', 'Node.kids.[0].kids.[1].label')
		);
	});

	it(`should collect errors from every level`, () => {
		const result = node.verify({label: 1, kids: [{label: 2}, {label: 'ok', kids: [{}]}]});

		expect(errorsOf(result).map(([, path]) => path)).toEqual([
			['label'],
			['kids', 0, 'label'],
			['kids', 1, 'kids', 0, 'label']
		]);
	});

	it(`should expect an object for self`, () => {
		expect(errorsOf(node.verify({label: 'a', kids: ['x']}))).toEqual([
			['Expected an object, received a string', ['kids', 0]]
		]);
	});

	it(`should work in unions, like a linked list ending with null`, () => {
		const list = new Schema({name: 'List', fields: {value: 'int', next: 'self | null'}});

		expect(list.verify({value: 1, next: {value: 2, next: null}}).ok).toBe(true);
		expect(errorsOf(list.verify({value: 1, next: {value: 'x', next: null}}))).toEqual([
			['Expected an integer, received a string', ['next', 'value']]
		]);
		expect(list.verify({value: 1}).ok).toBe(false);
	});

	it(`should refer to the outermost schema from inline objects and variants`, () => {
		const comment = new Schema({
			name: 'Comment',
			fields: {
				text: 'string',
				meta: {types: 'object?', fields: {parent: 'self?'}},
				body: {
					types: 'object',
					discriminator: 'kind',
					variants: {quote: {fields: {of: 'self'}}, plain: {fields: {}}}
				}
			}
		});
		const plain = {kind: 'plain'};

		expect(comment.verify({text: 'a', body: {kind: 'quote', of: {text: 'b', body: plain}}}).ok).toBe(
			true
		);
		expect(
			errorsOf(
				comment.verify({
					text: 'a',
					body: plain,
					meta: {parent: {text: 'b', body: {kind: 'quote', of: {text: 5, body: plain}}}}
				})
			)
		).toEqual([['Expected a string, received an integer', ['meta', 'parent', 'body', 'of', 'text']]]);
	});

	it(`should refer to its own schema inside a named schema`, () => {
		const category = new Schema({name: 'Category', fields: {name: 'string', sub: 'self[]?'}});
		const shop = new Schema({
			name: 'Shop',
			fields: {title: 'string', categories: 'category[]'},
			custom: {schemas: {category}}
		});

		expect(shop.verify({title: 't', categories: [{name: 'a', sub: [{name: 'b'}]}]}).ok).toBe(true);
		// A shop isn't a category, so self in Category never means Shop.
		expect(errorsOf(shop.verify({title: 't', categories: [{name: 'a', sub: [{title: 'x'}]}]}))).toEqual([
			['Unknown field', ['categories', 0, 'sub', 0, 'title']],
			['Required', ['categories', 0, 'sub', 0, 'name']]
		]);
	});

	it(`should work in tuples and records`, () => {
		const tree = new Schema({
			name: 'T',
			fields: {
				pair: {types: 'array?', items: ['string', 'self?']},
				named: {types: 'object?', values: 'self'}
			}
		});

		expect(tree.verify({pair: ['a', {named: {x: {}}}]}).ok).toBe(true);
		expect(errorsOf(tree.verify({named: {x: {pair: [1]}}}))).toEqual([
			['Expected a string, received an integer', ['named', 'x', 'pair', 0]]
		]);
	});

	it(`should apply the transform only to the top-level output, not to self values`, () => {
		type Tree = {kids?: Tree[]};
		const size = (tree: Tree): number => 1 + (tree.kids ?? []).reduce((sum, kid) => sum + size(kid), 0);
		const counted = new Schema({
			name: 'Counted',
			fields: {kids: 'self[]?'},
			transform: (data) => ({count: size(data), kids: data.kids})
		});

		expect(counted.verify({kids: [{}, {kids: [{}]}]}).data).toStrictEqual({
			count: 4,
			kids: [{}, {kids: [{}]}]
		});
	});

	it(`should apply the transform where a schema with self is used by name`, () => {
		const category = new Schema({
			name: 'Category',
			fields: {name: 'string', sub: 'self[]?'},
			transform: (data) => data.name.toUpperCase()
		});
		const shop = new Schema({name: 'Shop', fields: {top: 'category'}, custom: {schemas: {category}}});

		expect(shop.verify({top: {name: 'a', sub: [{name: 'b'}]}}).data).toStrictEqual({top: 'A'});
	});

	it(`should fail an object that contains itself`, () => {
		const cyclic: Record<string, unknown> = {label: 'a'};
		cyclic.kids = [{label: 'b', kids: [cyclic]}];

		const result = node.verify(cyclic);

		expect(errorsOf(result)).toEqual([['Circular reference', ['kids', 0, 'kids', 0]]]);
		expect(result.errorCode).toBe(schemaError('circular_reference', 'Node.kids.[0].kids.[0]'));
	});

	it(`should accept the same object in several places when it doesn't contain itself`, () => {
		const shared = {label: 's'};

		expect(node.verify({label: 'a', kids: [shared, shared, {label: 'c', kids: [shared]}]}).ok).toBe(true);
	});

	it(`should fail input nested more than 256 objects deep by default`, () => {
		expect(node.verify(chain(255)).ok).toBe(true);

		const result = node.verify(chain(256));
		expect(result.ok).toBe(false);
		expect(result.errorCode).toMatch(/\|max_depth_exceeded$/);
		expect(errorsOf(result).map(([message]) => message)).toEqual(['Nested more than 256 objects deep']);
	});

	it(`should fail very deep input quickly, without exhausting the call stack`, () => {
		const result = node.verify(chain(100000));

		expect(result.ok).toBe(false);
		expect(errorsOf(result)).toHaveLength(1);
		expect(result.errorCode).toMatch(/\|max_depth_exceeded$/);
	});

	it(`should use the maxDepth flag, and no limit when it's 0`, () => {
		const result = node.verify(chain(5), {maxDepth: 3});

		expect(errorsOf(result)).toEqual([
			['Nested more than 3 objects deep', ['kids', 0, 'kids', 0, 'kids', 0]]
		]);
		expect(node.verify(chain(400), {maxDepth: 0}).ok).toBe(true);
	});

	it(`should count nested objects of schemas that don't use self toward maxDepth`, () => {
		const flat = new Schema({
			name: 'F',
			fields: {a: {types: 'object', fields: {b: {types: 'object', fields: {}}}}}
		});

		expect(flat.verify({a: {b: {}}}, {maxDepth: 3}).ok).toBe(true);
		expect(flat.verify({a: {b: {}}}, {maxDepth: 2}).ok).toBe(false);
	});

	it(`should not allow a custom type named self`, () => {
		for (const custom of [{enums: {self: ['a']}}, {verifiers: {self: (): never => undefined as never}}]) {
			expect(
				() => new Schema<any, any, any>({name: 'S', fields: {a: 'string'}, custom: custom})
			).toThrow(
				`Schema 'S' custom type 'self' has the reserved name 'self', which refers to the schema itself.`
			);
		}
	});

	it(`should not allow object and self in the same field`, () => {
		expect(() => new Schema({name: 'S', fields: {a: 'object | self'}})).toThrow(
			`Schema 'S' field 'a' lists 'object' and 'self'.`
		);
		expect(() => new Schema({name: 'S', fields: {a: 'self | null'}})).not.toThrow();
	});
});
