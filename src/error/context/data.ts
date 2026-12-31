
/**
 * Contains the root entity responsible for error and path to origin involved in error.
 *
 * @category Errors
 */
export interface ErrorContextData {
	/** Root object, node, or other origin responsible for error code. */
	root: string;
	/** Ordered nodes, components, entities, and properties forming error path from origin. */
	path?: string[];
}
