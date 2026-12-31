
/**
 * Type signature for predicate functions for matchers.
 * @typeParam		InputT - Expected argument type.
 *
 * @category Matcher Predicate Functions
 */
export type Predicate<InputT = unknown> = (value?: InputT | null) => Promise<boolean>;
