/**
 *	MIT License
 *
 *	Copyright (c) 2019 - 2026 Toreda, Inc.
 *
 *	Permission is hereby granted, free of charge, to any person obtaining a copy
 *	of this software and associated documentation files (the "Software"), to deal
 *	in the Software without restriction, including without limitation the rights
 *	to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *	copies of the Software, and to permit persons to whom the Software is
 *	furnished to do so, subject to the following conditions:

 * 	The above copyright notice and this permission notice shall be included in all
 * 	copies or substantial portions of the Software.
 *
 * 	THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *	IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *	FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * 	AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *	LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *	OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * 	SOFTWARE.
 *
 */

import {
	type Id,
	idMake,
	stringValue,
	type Text,
	textMake,
	type Strong,
	strongMake
} from '@toreda/strong-types';
import {type TracerExplain} from './tracer/explain';
import {type TracerInit} from './tracer/init';
import Defaults from './defaults';
import {type Primitive} from '@toreda/types';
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

	// Strong types are far more expensive to create than the rest of the tracer and most
	// tracers never use them. Each one is created the first time its getter is used. Until
	// then, the matching `init` property holds its value.
	private objNameId?: Id;
	private propNameId?: Id;
	private propValueText?: Text;
	private valueStrong?: Strong<unknown>;
	private initObjName: string;
	private initPropName: string;
	private initPropValue: string;
	private initValue: unknown;

	constructor(init?: TracerInit) {
		this.path = this.mkPath(init?.path);
		this.pathSeparator = stringValue(init?.pathSeparator, Defaults.Tracer.PathSeparator);
		// Copied so tracers never share params with each other or with the caller.
		this.params = Array.isArray(init?.params) ? [...init.params] : [];
		this.initObjName = stringValue(init?.targetObjName, Defaults.Tracer.TargetObjName);
		this.initPropName = stringValue(init?.targetPropName, Defaults.Tracer.TargetPropName);
		this.initPropValue =
			init?.targetPropValue !== undefined
				? String(init.targetPropValue)
				: Defaults.Tracer.TargetPropValue;
		this.initValue = init?.value;
	}

	/**
	 * Target Object Name
	 *
	 * Name of the the tracer's target object.
	 */
	public get targetObjName(): Id {
		if (!this.objNameId) {
			// Set after creation because strong types reset to the initial value they're created with.
			this.objNameId = idMake(Defaults.Tracer.TargetObjName);
			this.objNameId(this.initObjName);
		}

		return this.objNameId;
	}

	/**
	 * Target Property Name
	 *
	 * Name of the tracer's target property.
	 */
	public get targetPropName(): Id {
		if (!this.propNameId) {
			this.propNameId = idMake(Defaults.Tracer.TargetPropName);
			this.propNameId(this.initPropName);
		}

		return this.propNameId;
	}

	public get targetPropValue(): Text {
		if (!this.propValueText) {
			this.propValueText = textMake(Defaults.Tracer.TargetPropValue);
			this.propValueText(this.initPropValue);
		}

		return this.propValueText;
	}

	public get value(): Strong<unknown> {
		if (!this.valueStrong) {
			// Strong types can't hold null, so a null value has to be the fallback.
			this.valueStrong = strongMake<unknown>(this.initValue === null ? null : undefined);
			this.valueStrong(this.initValue);
		}

		return this.valueStrong;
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
	public targetLabel(objName: string = this.currObjName()): string {
		if (!objName) {
			return Defaults.Tracer.TargetObjName;
		}

		const propName = this.currPropName();
		if (!propName) {
			return objName;
		}

		const propValue = this.currPropValue();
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
		const content = this.valueContent(target ? target.value : this.currValue());
		// Joining an array which contains a symbol throws.
		const params = this.params
			.map((param) => (typeof param === 'symbol' ? String(param) : param))
			.join(', ');
		const paramsText = params !== '' ? ` ${params}` : '';

		return `${label}${content} [${this.path.length} items] ${this.path.join(' ')}${paramsText}`;
	}

	private currObjName(): string {
		return this.objNameId ? this.objNameId() : this.initObjName;
	}

	private currPropName(): string {
		return this.propNameId ? this.propNameId() : this.initPropName;
	}

	private currPropValue(): string {
		return this.propValueText ? this.propValueText() : this.initPropValue;
	}

	private currValue(): unknown {
		return this.valueStrong ? this.valueStrong() : this.initValue;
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
			targetObjName: this.currObjName(),
			targetPropName: this.currPropName(),
			targetPropValue: this.currPropValue()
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
			targetObjName: this.currObjName(),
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
				const msg = stringValue((e as Error)?.message, 'cant read error message');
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
		this.initObjName = Defaults.Tracer.TargetObjName;
		this.initPropName = Defaults.Tracer.TargetPropName;
		this.objNameId?.reset();
		this.propNameId?.reset();
	}

	public reset(): void {
		this.clearTarget();
		this.initPropValue = Defaults.Tracer.TargetPropValue;
		this.initValue = undefined;
		this.propValueText?.reset();
		this.valueStrong?.reset();
		this.params.length = 0;
		this.path.length = 0;
	}
}
