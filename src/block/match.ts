import {Block} from '../block';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {matcherMkAtLeastOneType, matcherMkType} from '../matcher/value';
import {type TypeSpec} from '../type/name';
import {type BlockInit} from './init';

/**
 * Matchers after `must.match` and `matches`.
 *
 * @category Rulesets
 */
export class BlockMatch<InputT = unknown> extends Block<Statement<InputT>> {
	/** Value matches the type spec. */
	public readonly type: MatcherFactory<InputT, [spec: TypeSpec]>;
	/** Value matches at least one of the type specs. */
	public readonly atLeastOneType: MatcherFactory<InputT, [specs: readonly TypeSpec[]]>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				tracer: init.tracer,
				blockType: 'match',
				name: init.name
			},
			init.stmt
		);

		const next: BlockInit<InputT> = {...init, tracer: this.tracer};
		this.type = matcherMkType(next);
		this.atLeastOneType = matcherMkAtLeastOneType(next);
	}
}
