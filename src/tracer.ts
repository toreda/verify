import {stringValue} from './string/value';
import {type TracerExplain} from './tracer/explain';
import {type TracerInit} from './tracer/init';
import Defaults from './defaults';
import {type Primitive} from '@toreda/shared-types';
import {tracerPrintable} from './tracer/printable';

/**
 * Tracer
 *
 * Create a readable string to uniquely identify element instances based on their
 * position in the schema tree relative to the root schema.
 * @example
 * ```typescript
 * const tracer = new Tracer();
 * ```
 *
 * @remarks
 * Property name and parent element aren't specific enough to uniquely identify elements
 * in recursively verified schemas, which may contain multiple sub-schemas with the same
 * element names. e.g. schemaA.text and schemaA.schemaA.text would both look similar
 * without the full path.
 *
 * @category Tracers
 */
export class Tracer {
	public readonly path: string[];
	/** Character separating path elements in the current path string. */
	public readonly pathSeparator: string;
	/**
	 * Trace Parameters
	 *
	 * Parameters used in actions or to execute nodes being traced.
	 */
	public readonly params: Primitive[];

	/** Name of the tracer's target object. */
	public targetObjName: string;
	/** Name of the tracer's target property. */
	public targetPropName: string;
	/** Current value of the tracer's target property, as a string. */
	public targetPropValue: string;
	/** Value being traced. */
	public value: unknown;

	constructor(init?: TracerInit) {
		this.path = this.mkPath(init?.path);
		this.pathSeparator =
			stringValue(Defaults.Tracer.PathSeparator, init?.pathSeparator) ?? Defaults.Tracer.PathSeparator;
		// Copied so tracers never share params with each other or with the caller.
		this.params = Array.isArray(init?.params) ? [...init.params] : [];
		this.targetObjName =
			stringValue(Defaults.Tracer.TargetObjName, init?.targetObjName) ?? Defaults.Tracer.TargetObjName;
		this.targetPropName =
			stringValue(Defaults.Tracer.TargetPropName, init?.targetPropName) ??
			Defaults.Tracer.TargetPropName;
		this.targetPropValue =
			init?.targetPropValue !== undefined
				? String(init.targetPropValue)
				: Defaults.Tracer.TargetPropValue;
		this.value = init?.value;
	}

	/**
	 * Current Path String
	 *
	 *	Convert tracer's current path to a string.
	 */
	public current(): string {
		return this.path.join(this.pathSeparator);
	}

	/**
	 * Target Label
	 *
	 * Current tracer target as a readable string. Accounts for the target object, prop,
	 * and values (if set).
	 * @param objName	Used in place of the tracer's target object name when provided.
	 */
	public targetLabel(objName: string = this.targetObjName): string {
		if (!objName) {
			return Defaults.Tracer.TargetObjName;
		}

		const propName = this.targetPropName;
		if (!propName) {
			return objName;
		}

		const propValue = this.targetPropValue;
		return propValue ? `${objName}.${propName} (curr: ${propValue})` : `${objName}.${propName}`;
	}

	/**
	 * Limit text length so messages stay readable when values are very large.
	 */
	private shorten(text: string): string {
		const max = Defaults.Tracer.MaxContentLength;

		return text.length > max ? `${text.slice(0, max)}... ${text.length} chars` : text;
	}

	public valueContent(input: unknown): string {
		if (Object(input) !== input) {
			if (input === '') {
				return ` ('')`;
			} else {
				// Template literals throw on symbols. String() does not.
				return ` (${this.shorten(String(input))})`;
			}
		} else {
			return '';
		}
	}

	/**
	 * Describe the traced element as a readable string.
	 * @param target	Object name and value to describe in place of the ones stored in the tracer.
	 *					Use when the tracer is shared by async calls, which could otherwise replace
	 *					each other's stored values.
	 */
	public explain(target?: TracerExplain): string {
		const label = this.targetLabel(target?.objName);
		const content =
			target?.omitValue === true ? '' : this.valueContent(target ? target.value : this.value);
		// Joining an array which contains a symbol throws.
		const params = this.params
			.map((param) => (typeof param === 'symbol' ? String(param) : param))
			.join(', ');
		const paramsText = params !== '' ? ` ${params}` : '';

		const path = this.path.join(' ');
		const pathText = path !== '' ? ` ${path}` : '';

		return `${label}${content}${pathText}${paramsText}`;
	}

	private mkPath(parts?: string | string[]): string[] {
		if (Array.isArray(parts)) {
			return [...parts];
		}

		if (typeof parts === 'string') {
			return [parts];
		}

		return [];
	}

	public child(id: string): Tracer {
		if (typeof id !== 'string' || !id) {
			return this;
		}

		return new Tracer({
			path: [...this.path, id],
			params: this.params,
			pathSeparator: this.pathSeparator,
			targetObjName: this.targetObjName,
			targetPropName: this.targetPropName,
			targetPropValue: this.targetPropValue
		});
	}

	/**
	 * Copy tracer with a different target property. Path is unchanged and the original
	 * tracer is not modified.
	 * @param propName	Target property name. Use an empty string for no target property.
	 */
	public withTargetProp(propName: string): Tracer {
		return new Tracer({
			path: this.path,
			params: this.params,
			pathSeparator: this.pathSeparator,
			targetObjName: this.targetObjName,
			targetPropName: propName
		});
	}

	public addPath(...parts: Primitive[]): number {
		let added = 0;
		for (const part of parts) {
			try {
				const str = part?.toString();
				if (typeof str === 'string') {
					this.path.push(str);
					added++;
				}
			} catch (e: unknown) {
				const msg =
					stringValue('cant read error message', (e as Error)?.message) ??
					'cant read error message';
				console.error(`tracer.addPath error: ${msg}`);
			}
		}

		return added;
	}

	/**
	 * Add any type that supports `toString()` to tracer params. Used for
	 * debugging and var identification.
	 * @param params
	 */
	public addParam(...params: unknown[]): void {
		if (!Array.isArray(params)) {
			return;
		}

		for (const param of params) {
			try {
				if (Array.isArray(param)) {
					this.params.push(this.arrayContent(param));
				} else if (tracerPrintable(param)) {
					this.params.push(this.shorten(param.toString()));
				} else {
					this.params.push('not_printable');
				}
			} catch (e) {}
		}
	}

	private arrayContent(items: unknown[]): string {
		const max = Defaults.Tracer.MaxContentLength;
		// Each item adds at least 1 separator, so items after the first `max` never fit.
		const text = items.slice(0, max + 1).toString();

		return text.length > max ? `${text.slice(0, max)}... ${items.length} items` : text;
	}

	public clearTarget(): void {
		this.targetObjName = Defaults.Tracer.TargetObjName;
		this.targetPropName = Defaults.Tracer.TargetPropName;
	}

	public reset(): void {
		this.clearTarget();
		this.targetPropValue = Defaults.Tracer.TargetPropValue;
		this.value = undefined;
		this.params.length = 0;
		this.path.length = 0;
	}
}
