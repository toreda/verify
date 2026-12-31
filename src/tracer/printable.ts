
/**
 * Values added to tracer paths or params should support
 * this type.
 *
 * @category Tracers
 */
export interface TracerPrintable {
	toString(): string;
}

/**
 * Check if value supports toString().
 * @param value
 *
 * @category Tracers
 */
export function tracerPrintable(value: unknown): value is TracerPrintable {
	const target = value as TracerPrintable;

	return typeof target?.toString === 'function';
}
