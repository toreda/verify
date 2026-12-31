
import {type Primitive} from '@toreda/shared-types';
import {Block} from '../block';
import {type MatcherFactory} from '../matcher/factory';
import {Statement} from '../statement';
import {BlockBe} from './be';
import {BlockContains} from './contains';
import {BlockMatch} from './match';
import {matcherMkEqual} from '../matcher/mk/equal';
import {type BlockInit} from './init';
import {matcherMkHaveProperty} from '../matcher/mk/have/property';
import {matcherMkHavePropertyWithType} from '../matcher/mk/have/property/with/type';

/**
 * Must (Block)
 *
 * Adds `must` property to rule statements for grammar purposes.
 * @remarks
 * Immediately follows: `value`, `and`, `or` blocks in a statement.
 * @example
 * ```ts
 * value.must.be.greaterThan(10);
 * ```
 * ```ts
 * value.must.be.iterable().and.must.be.equalTo(['a']);
 * ```
 * ```ts
 * value.must.contain.oneOf(['a', 'b', 'c']);
 * ```
 * @category Rule Blocks
 */
export class BlockMust<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly be: BlockBe<InputT>;
	public readonly match: BlockMatch<InputT>;
	public readonly equal: MatcherFactory<InputT, Primitive, Block<Statement<InputT>>>;
	public readonly contain: BlockContains<InputT>;
	public readonly haveProperty: MatcherFactory<InputT, string, Block<Statement<InputT>>>;
	public readonly havePropertyWithType: MatcherFactory<InputT, string, Block<Statement<InputT>>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				name: init.name,
				tracer: init.tracer,
				blockType: 'must'
			},
			init.stmt
		);
		this.match = new BlockMatch<InputT>({
			...init,
			name: 'match',
			tracer: this.tracer
		});
		this.equal = matcherMkEqual<InputT>({...init, name: 'equalTo', tracer: this.tracer});
		this.haveProperty = matcherMkHaveProperty({...init, name: 'haveProperty', tracer: this.tracer});
		this.havePropertyWithType = matcherMkHavePropertyWithType({
			...init,
			name: 'havePropertyWithType',
			tracer: this.tracer
		});
		this.be = new BlockBe<InputT>({
			...init,
			name: 'be',
			tracer: this.tracer
		});
		this.contain = new BlockContains<InputT>({
			...init,
			name: 'contain',
			tracer: this.tracer
		});
	}
}
