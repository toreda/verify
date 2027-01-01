import {type BlockInit} from '../block/init';
import {BlockLink} from '../block/link';
import {type Predicate} from '../predicate';
import {type MatcherFactory} from './factory';
import {type MatcherJsonHook} from './json';

/**
 * What a matcher checks, created each time its matcher function is called.
 */
export interface MatcherSpec {
	/** Name used in the matcher's failure message, e.g. `<` or `int`. */
	name: string;
	/** Returns `true` when the value passes. */
	fn: Predicate;
	/** Arguments included in the failure message. */
	params?: unknown[];
	/** `false` when the arguments can't be used. The matcher then always fails, even with `not`. */
	argsValid?: boolean;
	/** Returns `false` for values the matcher can't check. They fail, even with `not`. */
	supports?: (value: unknown) => boolean;
	/** Describes what the matcher accepts as JSON Schema, for `schema.toJsonSchema`. */
	json?: MatcherJsonHook;
}

/**
 * Create a matcher function for a rule chain. Each call adds a matcher made by `mk` to the
 * statement and returns a link that continues the chain.
 * @param init		Block data: the statement, tracer, and flags.
 * @param mk		Creates the matcher from the call's arguments.
 */
export function matcherMk<InputT, ArgsT extends unknown[]>(
	init: BlockInit<InputT>,
	mk: (...args: ArgsT) => MatcherSpec
): MatcherFactory<InputT, ArgsT> {
	return (...args: ArgsT): BlockLink<InputT> => {
		// Created on each call. A link created once would be shared by every chain using this
		// matcher, and its `and`/`or` blocks would create matchers forever.
		const link = new BlockLink<InputT>(init);
		const spec = mk(...args);

		init.stmt.addMatcher({
			name: spec.name,
			fn: spec.fn,
			flags: init.flags,
			tracer: init.tracer,
			params: spec.params,
			argsValid: spec.argsValid,
			supports: spec.supports,
			json: spec.json
		});

		return link;
	};
}
