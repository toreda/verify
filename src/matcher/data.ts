import type {BlockFlags} from '../block/flags';
import {type Predicate} from '../predicate';
import {Tracer} from '../tracer';
import {type MatcherJsonHook} from './json';

/**
 * Data used to create a callable matcher.
 *
 * @category Matchers
 */
export interface MatcherData {
	/**
	 * Matcher Call Name
	 *
	 * Unique name identifying bound matcher. No character or
	 * length, or content limitations. Short, readable, and unique names are
	 * ideal because the ID is used in debugging and stack traces.
	 */
	name: string;
	/**
	 * Predicate Function
	 *
	 * Receives the value being verified and returns `true` when it passes.
	 */
	fn: Predicate;
	tracer: Tracer;
	/**
	 * Matcher Params
	 *
	 * (optional) arguments the matcher was called with. Included in the matcher's
	 * description when it fails.
	 */
	params?: unknown[];
	/**
	 * Matcher Arguments Valid
	 *
	 * (optional) Set to `false` when the matcher was called with arguments it can't use. The
	 * matcher always fails, even when inverted by `not`.
	 */
	argsValid?: boolean;
	/**
	 * Value Supported
	 *
	 * (optional) Determines if the matcher can check a value. When it returns `false` the
	 * matcher fails, even when inverted by `not`.
	 */
	supports?: (value: unknown) => boolean;
	/**
	 * Matcher Call Flags
	 *
	 * (optional) flags passed to a matcher during binding to change  behavior.
	 */
	flags?: BlockFlags;
	/**
	 * JSON Schema
	 *
	 * (optional) Describes what the matcher accepts as JSON Schema, for `schema.toJsonSchema`.
	 */
	json?: MatcherJsonHook;
}
