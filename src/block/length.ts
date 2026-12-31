import {Block} from '../block';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {
	matcherMkBetween,
	matcherMkGreaterThan,
	matcherMkGreaterThanOrEqualTo,
	matcherMkLessThan,
	matcherMkLessThanOrEqualTo
} from '../matcher/number';
import {matcherMkEqualTo} from '../matcher/value';
import {type BlockInit} from './init';

/**
 * Matchers after `has.length`. They check the value's `length` property.
 *
 * @category Rulesets
 */
export class BlockLength<InputT = unknown> extends Block<Statement<InputT>> {
	/** Length is less than `right`. */
	public readonly lessThan: MatcherFactory<InputT, [right: number]>;
	/** Length is less than or equal to `right`. */
	public readonly lessThanOrEqualTo: MatcherFactory<InputT, [right: number]>;
	/** Length is greater than `right`. */
	public readonly greaterThan: MatcherFactory<InputT, [right: number]>;
	/** Length is greater than or equal to `right`. */
	public readonly greaterThanOrEqualTo: MatcherFactory<InputT, [right: number]>;
	/** Length is greater than `min` and less than `max`. */
	public readonly between: MatcherFactory<InputT, [min: number, max: number]>;
	/** Length is exactly `right`. */
	public readonly equalTo: MatcherFactory<InputT, [right: number]>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				tracer: init.tracer,
				name: init.name,
				blockType: 'length'
			},
			init.stmt
		);

		// Matchers check the target property instead of the value itself. Set on a copy because
		// the provided tracer is shared with blocks that check the value.
		const next: BlockInit<InputT> = {...init, tracer: init.tracer.withTargetProp('length')};

		this.lessThan = matcherMkLessThan(next);
		this.lessThanOrEqualTo = matcherMkLessThanOrEqualTo(next);
		this.greaterThan = matcherMkGreaterThan(next);
		this.greaterThanOrEqualTo = matcherMkGreaterThanOrEqualTo(next);
		this.between = matcherMkBetween(next);
		this.equalTo = matcherMkEqualTo<InputT, number>(next);
	}
}
