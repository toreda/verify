import {Block} from '../block';
import {type MatcherFactory} from '../matcher/factory';
import {type ForNumber, type ForString, matcherFor} from '../matcher/for';
import {matcherMkInt, matcherMkNegativeInt, matcherMkPositiveInt, matcherMkUInt} from '../matcher/number';
import {matcherMkArray, matcherMkHtml5Tag, matcherMkIpv4Addr, matcherMkIpv6Addr} from '../matcher/value';
import {Statement} from '../statement';
import {type BlockInit} from './init';

/**
 * Matchers after `a` or `an`. Both have the same matchers, so `is.an.int()` and `is.a.int()`
 * are the same.
 *
 * @category Rulesets
 */
export class BlockArticle<InputT = unknown> extends Block<Statement<InputT>> {
	/** Value is an array. */
	public readonly array: MatcherFactory<InputT>;
	/** Value is an integer. */
	public readonly int: ForNumber<InputT, MatcherFactory<InputT>>;
	/** Value is an integer that is `0` or greater. */
	public readonly uint: ForNumber<InputT, MatcherFactory<InputT>>;
	/** Value is an integer greater than `0`. */
	public readonly positiveInt: ForNumber<InputT, MatcherFactory<InputT>>;
	/** Value is an integer less than `0`. */
	public readonly negativeInt: ForNumber<InputT, MatcherFactory<InputT>>;
	/** Value is a valid IPv4 address. */
	public readonly ipv4Addr: ForString<InputT, MatcherFactory<InputT>>;
	/** Value is a valid IPv6 address. */
	public readonly ipv6Addr: ForString<InputT, MatcherFactory<InputT>>;
	/** Value is a valid HTML5 tag name. */
	public readonly html5Tag: ForString<InputT, MatcherFactory<InputT>>;

	constructor(init: BlockInit<InputT>) {
		super(
			{
				name: init.name,
				blockType: init.name === 'a' ? 'a' : 'an',
				tracer: init.tracer
			},
			init.stmt
		);

		const next: BlockInit<InputT> = {...init, tracer: this.tracer};
		this.array = matcherMkArray(next);
		this.int = matcherFor(matcherMkInt(next));
		this.uint = matcherFor(matcherMkUInt(next));
		this.positiveInt = matcherFor(matcherMkPositiveInt(next));
		this.negativeInt = matcherFor(matcherMkNegativeInt(next));
		this.ipv4Addr = matcherFor(matcherMkIpv4Addr(next));
		this.ipv6Addr = matcherFor(matcherMkIpv6Addr(next));
		this.html5Tag = matcherFor(matcherMkHtml5Tag(next));
	}
}
