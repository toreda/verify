import {type VerifierLabel} from './label';

/**
 * (optional) Flags that turn verifier behaviors on/off.
 *
 * @category Verifiers
 */
export interface VerifierFlags {
	/**
	 * Max number of failed matchers that are forgiven. Verification fails when more matchers
	 * fail. Counts every failed matcher in the verifier and all of its sub-verifiers, so the
	 * limit applies to the whole tree, not to each level.
	 * @default 0
	 */
	maxFails?: number;
	/**
	 * Max number of errors before verifier aborts and returns error status.
	 * The default is typically 0, but each verifier implements its own limits.
	 * @default 0
	 * @example
	 * ```ts
	 * const flags verifierMkFlags({
	 * maxErrors: 1
	 * });
	 * ```
	 */
	maxErrors?: number;
	/**
	 * Length properties. Only used when relevant to verifier.
	 */
	length?: {
		min?: number;
		max?: number;
	};
	/**
	 * Do not trim the string value before validation. String values are automatically trimmed
	 * prior to validation unless this flag is true. Trimming values which have already been
	 * Default: true
	 */
	notrim?: boolean;
	error?: {
		root?: string;
		pathPrepend?: string[];
		pathAppend?: string[];
	};
	/**
	 * Extra flags to allow patterns which are otherwise disallowed by default.
	 */
	allow?: {
		/**
		 * Allow empty string values. Empty strings and strings that trim down to empty strings
		 * fail validation when set to `false`.
		 * Default: false
		 */
		empty?: boolean;
		null?: boolean;
	};
	valueLabel?: VerifierLabel | string;
	/**
	 * Leave values out of `failedMatchers`, so `value (150) is < 100` reads `value is < 100`. Use
	 * it when values can be sensitive and descriptions are logged or stored. Schemas set it for
	 * field rules, so their error codes don't include values.
	 * @default false
	 */
	omitValues?: boolean;
}
