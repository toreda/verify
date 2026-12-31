import {Block} from '../block';
import {type MatcherFactory} from '../matcher/factory';
import {type ForCollection, type ForObject, matcherFor} from '../matcher/for';
import {matcherMkHaveProperty, matcherMkHavePropertyWithType} from '../matcher/value';
import {Statement} from '../statement';
import {type TypeSpec} from '../type/name';
import {BlockBe} from './be';
import {BlockContains} from './contains';
import {BlockMatch} from './match';
import {type BlockInit} from './init';

/**
 * Blocks and matchers after `must`.
 *
 * @category Rulesets
 */
export class BlockMust<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly be: BlockBe<InputT>;
	public readonly match: BlockMatch<InputT>;
	public readonly contain: ForCollection<InputT, BlockContains<InputT>>;
	/**
	 * Value has the named property, even when its value is `undefined`. Properties every object
	 * has, like `toString`, only count when the object defines its own.
	 */
	public readonly haveProperty: ForObject<InputT, MatcherFactory<InputT, [name: string]>>;
	/** Value has the named property, and the property matches the type spec. */
	public readonly havePropertyWithType: ForObject<
		InputT,
		MatcherFactory<InputT, [name: string, spec: TypeSpec]>
	>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				name: init.name,
				tracer: init.tracer,
				blockType: 'must'
			},
			init.stmt
		);

		const next: BlockInit<InputT> = {...init, tracer: this.tracer};
		this.match = new BlockMatch<InputT>({...next, name: 'match'});
		this.be = new BlockBe<InputT>({...next, name: 'be'});
		this.contain = matcherFor(new BlockContains<InputT>({...next, name: 'contain'}));
		this.haveProperty = matcherFor(matcherMkHaveProperty(next));
		this.havePropertyWithType = matcherFor(matcherMkHavePropertyWithType(next));
	}
}
