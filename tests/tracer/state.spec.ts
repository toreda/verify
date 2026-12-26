import {Tracer} from '../../src/tracer';

describe('Tracer state', () => {
	describe('params', () => {
		it(`should not share params between parent, child, and sibling tracers`, () => {
			const parent = new Tracer({params: ['p']});
			const childA = parent.child('a');
			const childB = parent.child('b');
			childA.addParam('x');

			expect(childA.params).toEqual(['p', 'x']);
			expect(childB.params).toEqual(['p']);
			expect(parent.params).toEqual(['p']);
		});

		it(`should not clear parent params when a child is reset`, () => {
			const parent = new Tracer({params: ['p']});
			parent.child('a').reset();

			expect(parent.params).toEqual(['p']);
		});

		it(`should not change arrays passed in by the caller`, () => {
			const path = ['a'];
			const params = ['p'];
			const custom = new Tracer({path: path, params: params});
			custom.addPath('b');
			custom.addParam('q');

			expect(custom.path).toEqual(['a', 'b']);
			expect(path).toEqual(['a']);
			expect(params).toEqual(['p']);
		});
	});

	describe('reset', () => {
		const init = {targetObjName: 'obj', targetPropName: 'prop', targetPropValue: 'pv', value: 7};

		it(`should clear values set at construction`, () => {
			const custom = new Tracer(init);
			custom.reset();

			expect(custom.targetObjName()).toBe('');
			expect(custom.targetPropName()).toBe('');
			expect(custom.targetPropValue()).toBe('');
			expect(custom.value()).toBeUndefined();
		});

		it(`should clear values set at construction after they are read`, () => {
			const custom = new Tracer(init);
			expect(custom.targetObjName()).toBe('obj');
			expect(custom.targetPropName()).toBe('prop');
			expect(custom.targetPropValue()).toBe('pv');
			expect(custom.value()).toBe(7);
			custom.reset();

			expect(custom.targetObjName()).toBe('');
			expect(custom.targetPropName()).toBe('');
			expect(custom.targetPropValue()).toBe('');
			expect(custom.value()).toBeUndefined();
		});

		it(`should clear target names a child copied from its parent`, () => {
			const child = new Tracer(init).child('c');
			child.clearTarget();

			expect(child.targetLabel()).toBe('');
		});
	});

	describe('child', () => {
		it(`should copy the parent's current target values`, () => {
			const parent = new Tracer({targetObjName: 'obj', targetPropName: 'prop'});
			parent.targetObjName('changed');
			const child = parent.child('c');
			parent.targetObjName('later');

			expect(child.targetLabel()).toBe('changed.prop');
		});
	});

	describe('explain', () => {
		it(`should describe values which can't be implicitly converted to strings`, () => {
			const custom = new Tracer({value: Symbol('s'), params: [Symbol('p') as any]});

			expect(custom.explain()).toContain('(Symbol(s))');
			expect(custom.explain()).toContain('Symbol(p)');
		});

		it(`should use provided target without storing it`, () => {
			const custom = new Tracer({targetObjName: 'obj', value: 1, path: 'p'});

			expect(custom.explain({objName: 'other', value: null})).toBe('other (null) [1 items] p');
			expect(custom.explain()).toBe('obj (1) [1 items] p');
		});
	});

	describe('addPath', () => {
		it(`should log the message from errors thrown by a path part`, () => {
			const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
			try {
				const part = {
					toString: (): string => {
						throw new Error('bad part');
					}
				};
				expect(new Tracer().addPath(part as any)).toBe(0);
				expect(spy).toHaveBeenCalledWith('tracer.addPath error: bad part');
			} finally {
				spy.mockRestore();
			}
		});
	});
});
