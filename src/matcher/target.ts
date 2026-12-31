
import {type BaseObject} from '@toreda/shared-types';
import {hasProperty} from '@toreda/strong-types';
import {Tracer} from '../tracer';

/**
 * Get the value a matcher should check. Returns the tracer's target property from `value`
 * when one is set, or `undefined` if `value` doesn't have it. Otherwise returns `value`.
 *
 * @category Matcher Factory Functions
 */
export function matcherTarget(tracer: Tracer, value?: unknown): unknown {
	if (!tracer || value === null || value === undefined) {
		return value;
	}

	const propName = tracer.targetPropName();
	if (!propName) {
		return value;
	}

	// Never fall back to the value itself. `5` has no length and must not be treated as one.
	if (!hasProperty(value, propName)) {
		return undefined;
	}

	const base = value as BaseObject;
	return base[propName];
}
