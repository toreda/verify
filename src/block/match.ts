
import {Block} from '../block';
import {matcherMkType} from '../matcher/mk/type';
import {matcherMkTypes} from '../matcher/mk/types';
import {Statement} from '../statement';
import {type MatcherFactory} from '../matcher/factory';
import {type BlockInit} from './init';
import {type SchemaFieldType} from '../schema/field/type';

/**
 * Match (Block)
 *
 * Adds `match` keyword to rule statements.
 *
 * @example
 * ```ts
 * value.must.match.type('string')
 * ```
 *
 * @category Rule Blocks
 */
export class BlockMatch<InputT = unknown> extends Block<Statement<InputT>> {
	public readonly type: MatcherFactory<InputT, SchemaFieldType<InputT>, Block<Statement<InputT>>>;
	public readonly atLeastOneType: MatcherFactory<InputT, string[], Block<Statement<InputT>>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				tracer: init.tracer,
				blockType: 'match',
				name: init.name
			},
			init.stmt
		);

		this.type = matcherMkType<InputT>({
			...init,
			tracer: this.tracer
		});
		this.atLeastOneType = matcherMkTypes<InputT>({
			...init,
			tracer: this.tracer
		});
	}
}
