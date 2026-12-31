/**
 * Matcher predicate. Receives the value being verified, which can be any value at runtime,
 * and returns `true` when it passes.
 *
 * @category Matchers
 */
export type Predicate = (value: unknown) => boolean;
