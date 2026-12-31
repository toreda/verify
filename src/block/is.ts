import {Statement} from '../statement';
import {Block} from '../block';
import {type MatcherFactory} from '../matcher/factory';
import {type ForNumber, type MatcherValue, matcherFor} from '../matcher/for';
import {
	matcherMkBetween,
	matcherMkDivisibleBy,
	matcherMkEven,
	matcherMkGreaterThan,
	matcherMkGreaterThanOrEqualTo,
	matcherMkLessThan,
	matcherMkLessThanOrEqualTo,
	matcherMkNaN,
	matcherMkOdd
} from '../matcher/number';
import {
	matcherMkEmpty,
	matcherMkEqualTo,
	matcherMkIsOneOf,
	matcherMkIterable,
	matcherMkTruthy,
	matcherMkType
} from '../matcher/value';
import {type TypeSpec} from '../type/name';
import {BlockArticle} from './article';
import {type BlockInit} from './init';
import {type BlockType} from './type';

/**
 * Matchers after `is`, and after `must.be`, which has the same matchers.
 *
 * @category Rulesets
 * @example
 * ```ts
 * value.is.lessThan(10)
 * value.is.equalTo(0)
 * value.is.type('string')
 * value.must.be.between(0, 100)
 * ```
 */
export class BlockIs<InputT = unknown> extends Block<Statement<InputT>> {
	/** Value is greater than `min` and less than `max`. */
	public readonly between: ForNumber<InputT, MatcherFactory<InputT, [min: number, max: number]>>;
	/** Value is less than `right`. */
	public readonly lessThan: ForNumber<InputT, MatcherFactory<InputT, [right: number]>>;
	/** Value is less than or equal to `right`. */
	public readonly lessThanOrEqualTo: ForNumber<InputT, MatcherFactory<InputT, [right: number]>>;
	/** Value is greater than `right`. */
	public readonly greaterThan: ForNumber<InputT, MatcherFactory<InputT, [right: number]>>;
	/** Value is greater than or equal to `right`. */
	public readonly greaterThanOrEqualTo: ForNumber<InputT, MatcherFactory<InputT, [right: number]>>;
	/** Value divides evenly by `by`. */
	public readonly divisibleBy: ForNumber<InputT, MatcherFactory<InputT, [by: number]>>;
	/** Value is an even integer. */
	public readonly even: ForNumber<InputT, MatcherFactory<InputT>>;
	/** Value is an odd integer. */
	public readonly odd: ForNumber<InputT, MatcherFactory<InputT>>;
	/**
	 * Value is `NaN`. Other matchers treat `NaN` as an unusable value, so use this to check for
	 * `NaN` on purpose.
	 */
	public readonly NaN: ForNumber<InputT, MatcherFactory<InputT>>;
	/** Value is strictly equal to `right`, like `===`. Arrays are equal when their items are. */
	public readonly equalTo: MatcherFactory<InputT, [right: MatcherValue<InputT>]>;
	/**
	 * Value is one of the listed values, compared like `Set` items. A list containing `NaN` is an
	 * invalid argument.
	 */
	public readonly oneOf: MatcherFactory<InputT, [list: readonly MatcherValue<InputT>[]]>;
	/** Value is an empty string, array, `Map`, `Set`, binary data, or object without keys. */
	public readonly empty: MatcherFactory<InputT>;
	/** Value matches the type spec, e.g. `'string'`, `'int[]'`, or `'url?'`. */
	public readonly type: MatcherFactory<InputT, [spec: TypeSpec]>;
	/** Value supports iteration, like a string, array, `Map`, or `Set`. */
	public readonly iterable: MatcherFactory<InputT>;
	/** Value is truthy. */
	public readonly truthy: MatcherFactory<InputT>;
	public readonly a: BlockArticle<InputT>;
	public readonly an: BlockArticle<InputT>;

	constructor(init: BlockInit<InputT>, blockType: BlockType = 'is') {
		super(
			{
				blockType: blockType,
				name: init.name,
				tracer: init.tracer
			},
			init.stmt
		);

		const next: BlockInit<InputT> = {...init, tracer: this.tracer};
		this.a = new BlockArticle<InputT>({...next, name: 'a'});
		this.an = new BlockArticle<InputT>({...next, name: 'an'});
		this.between = matcherFor(matcherMkBetween(next));
		this.lessThan = matcherFor(matcherMkLessThan(next));
		this.lessThanOrEqualTo = matcherFor(matcherMkLessThanOrEqualTo(next));
		this.greaterThan = matcherFor(matcherMkGreaterThan(next));
		this.greaterThanOrEqualTo = matcherFor(matcherMkGreaterThanOrEqualTo(next));
		this.divisibleBy = matcherFor(matcherMkDivisibleBy(next));
		this.even = matcherFor(matcherMkEven(next));
		this.odd = matcherFor(matcherMkOdd(next));
		this.NaN = matcherFor(matcherMkNaN(next));
		this.equalTo = matcherMkEqualTo<InputT, MatcherValue<InputT>>(next);
		this.oneOf = matcherMkIsOneOf<InputT, MatcherValue<InputT>>(next);
		this.empty = matcherMkEmpty(next);
		this.type = matcherMkType(next);
		this.iterable = matcherMkIterable(next);
		this.truthy = matcherMkTruthy(next);
	}
}
