/**
 * Object name and value described by `tracer.explain`.
 *
 * @category Tracers
 */
export interface TracerExplain {
	/** Label for the object being described. Uses the tracer's target object name when not set. */
	objName?: string;
	/** Value being described. */
	value: unknown;
	/** Leave the value out of the description. */
	omitValue?: boolean;
}
