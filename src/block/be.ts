import {Block} from '../block';
import {matcherMkEqual} from '../matcher/mk/equal';
import {matcherMkGreaterThan} from '../matcher/mk/greater/than';
import {matcherMkBetween} from '../matcher/mk/between';
import {matcherMkLessThan} from '../matcher/mk/less/than';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {BlockLink} from './link';
import {type BlockInit} from './init';
import {matcherMkType} from '../matcher/mk/type';
import {matcherMkTruthy} from '../matcher/mk/truthy';
import {matcherMkIterable} from '../matcher/mk/iterable';
import {BlockAn} from './an';
import {BlockA} from './a';
import {type SchemaFieldType} from '../schema/field/type';

/**
 * Matchers following 'be' in rule statements.
 *
 * @category Rule Blocks
 * @example
 * ```ts
 * value.must.be.lessThan(10)
 * ```
 * ```ts
 * // Strictly greater than 10
 * value.must.be.greaterThan(10)
 * ```
 * ```ts
 * // Strict equal 0
 * value.must.be.equalTo(0)
 * ```
 * ```ts
 * // Only array types allowed.
 * value.must.be.an.array()
 * ```
 * ```ts
 * value.must.be.truthy();
 * ```
 *
 * ```ts
 * value.must.be.an int();
 * ```
 */
export class BlockBe<InputT = unknown> extends Block<Statement<InputT>> {
	/**
	 * Checks whether value is strictly less than input.
	 * @example
	 *
	 * ```ts
	 * value.must.be.lessThan(100)
	 * ```
	 */
	public readonly lessThan: MatcherFactory<InputT, number, BlockLink<InputT>>;
	/**
	 * Checks whether value is strictly greater than input.
	 * @example
	 * ```ts
	 * value.must.be.greaterThan(0)
	 * ```
	 */
	public readonly greaterThan: MatcherFactory<InputT, number, BlockLink<InputT>>;
	/**
	 * Checks whether value is strictly equal to input including type and value without
	 * type coercion. Equivalent to `===`, but works with a variety of types.
	 * @example
	 * ```ts
	 * value.must.be.equalTo(99)
	 * ```
	 */
	public readonly between: MatcherFactory<InputT, number, BlockLink<InputT>>;
	public readonly equalTo: MatcherFactory<InputT, number, BlockLink<InputT>>;
	public readonly type: MatcherFactory<InputT, SchemaFieldType<InputT>, BlockLink<InputT>>;
	public readonly iterable: MatcherFactory<InputT, never, BlockLink<InputT>>;
	public readonly truthy: MatcherFactory<InputT, never, BlockLink<InputT>>;
	public readonly an: BlockAn<InputT>;
	public readonly a: BlockA<InputT>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				blockType: 'be',
				tracer: init.tracer,
				name: init.name
			},
			init.stmt
		);
		this.an = new BlockAn<InputT>({
			...init,
			name: 'an',
			tracer: this.tracer
		});
		this.a = new BlockA<InputT>({
			...init,
			name: 'a',
			tracer: this.tracer
		});
		this.between = matcherMkBetween<InputT>({
			...init,
			name: 'between',
			tracer: this.tracer
		});
		this.lessThan = matcherMkLessThan<InputT>({
			...init,
			name: '<',
			tracer: this.tracer
		});
		this.greaterThan = matcherMkGreaterThan<InputT>({
			...init,
			name: '>',
			tracer: this.tracer
		});
		this.equalTo = matcherMkEqual<InputT>({...init, name: '===', tracer: this.tracer});
		this.type = matcherMkType<InputT>({...init, name: 'type', tracer: this.tracer});
		this.iterable = matcherMkIterable<InputT>({...init, name: 'iterable', tracer: this.tracer});

		this.truthy = matcherMkTruthy<InputT>({...init, name: 'truthy', tracer: this.tracer});
	}
}
