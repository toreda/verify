import {type VerifierFlags} from './flags';

/**
 * @category Verifiers
 */
export interface VerifierParams<CollectionT = unknown> {
	/**
	 * Value to verify.
	 */
	value: unknown;
	/**
	 * Name of the collection being verified. Used in results to help identify why a value
	 * failed when there are many rules, statements, or nested verifiers.
	 */
	name: string;
	collection: CollectionT[];
	/**
	 * Flags that change verifier behavior. Each level in nested verifier calls receives them.
	 */
	flags?: VerifierFlags;
}
