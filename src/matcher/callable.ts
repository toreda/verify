import type {BlockFlags} from '../block/flags';
import {type Primitive} from '@toreda/shared-types';
import {type Predicate} from '../predicate';
import {booleanValue} from '../boolean/value';
import {stringValue} from '../string/value';
import {type Verifier} from '../verifier';
import {verifierResult} from '../verifier/result';
import {valueTypeLabel} from '../value/type/label';
import {matcherMkId} from './id';
import {matcherMessage} from './message';
import {type MatcherData} from './data';
import {Tracer} from '../tracer';
import {type VerifierCheck, verifierCheckReport} from '../verifier/check';
import {type VerifierFlags} from '../verifier/flags';
import Defaults from '../defaults';
import {type ReportResult} from '../result';
import {type JsonRule, type JsonValueType, type MatcherJsonHook, jsonNot} from './json';

/**
 * @category Matchers
 */
export class MatcherCallable<InputT = unknown> implements Verifier {
	public readonly id: string;
	public readonly predicate: Predicate;
	public readonly flags: BlockFlags;
	public readonly stored: Map<string, Primitive>;
	public readonly tracer: Tracer;
	private readonly argsValid: boolean;
	/** Matcher arguments as given, for readable messages. The tracer stores them as text. */
	private readonly params: readonly unknown[];
	private readonly supports?: (value: unknown) => boolean;
	private readonly json?: MatcherJsonHook;
	/** Name the matcher was created with, like `>` or `email`. */
	public readonly name: string;

	constructor(matcherId: number, data: MatcherData) {
		this.predicate = data.fn;
		this.argsValid = data.argsValid !== false;
		this.params = Array.isArray(data.params) ? [...data.params] : [];
		this.supports = data.supports;
		this.json = data.json;
		this.name = data.name;
		this.stored = new Map<string, Primitive>();
		this.flags = this.mkFlags(data?.flags);
		this.id = matcherMkId(matcherId, data);

		// Traces the path & names of each block accessed to reach this matcher. Used
		// for error reporting, debugging, and diagnostics.
		this.tracer = data.tracer.child(data.name);

		if (Array.isArray(data.params)) {
			this.tracer.addParam(...data.params);
		}
	}

	/**
	 * Create fully formed flags object with each property set to either a valid provided
	 * value, or set to the default value.
	 *
	 * @param input
	 */
	public mkFlags(input?: Partial<BlockFlags>): BlockFlags {
		const flags: BlockFlags = {
			invertResult: booleanValue(false, input?.invertResult) ?? false
		};

		if (input?.op !== undefined) {
			flags.op = input.op;
		}

		return flags;
	}

	/**
	 * Apply relevant result modifiers and transform the result value accordingly.
	 *
	 * @param result
	 */
	public applyMods(result: boolean): boolean {
		if (this.flags.invertResult === true) {
			return !result;
		}

		return result;
	}

	public verify(value: unknown, flags?: VerifierFlags): ReportResult<InputT> {
		return verifierCheckReport<InputT>(this.check(value, flags), value);
	}

	/**
	 * Same as `verify`, but returns the result without creating a result object.
	 * @internal
	 */
	public check(value: unknown, flags?: VerifierFlags): VerifierCheck {
		const ctx = verifierResult({
			name: 'predicate'
		});
		let errorCode = '';
		let errorReason: string | null = null;

		try {
			ctx.outcome = this.test(value) ? 'pass' : 'fail';
		} catch (e: unknown) {
			const msg = e instanceof Error ? e.message : 'nonerr_type';

			errorCode = `exception: ${msg}`;
			errorReason = matcherErrorReason(e);
			ctx.outcome = 'error';
		}

		if (ctx.outcome !== 'pass') {
			const valueLabel =
				stringValue(Defaults.Verifier.ValueLabel, flags?.valueLabel) ?? Defaults.Verifier.ValueLabel;
			// Value is passed in, not stored in the tracer, because concurrent calls share the tracer.
			const failed = this.tracer.explain({
				objName: valueLabel,
				value: value,
				omitValue: flags?.omitValues === true
			});
			ctx.failedMatchers.push(this.failedMessage(failed, errorReason));
			ctx.messages.push(matcherMessage(this.tracer.path, this.params, this.tracer.targetPropName));
		}

		return {result: ctx, errorCode: errorCode};
	}

	/**
	 * Failure message with why the matcher couldn't check the value, when it couldn't: its
	 * arguments were invalid, or it threw.
	 */
	private failedMessage(failed: string, errorReason: string | null): string {
		if (!this.argsValid) {
			return `${failed} (invalid arguments)`;
		}

		if (errorReason !== null) {
			return errorReason === '' ? `${failed} (error)` : `${failed} (error: ${errorReason})`;
		}

		return failed;
	}

	/**
	 * What the matcher accepts among values of JSON type `type`, with `not` applied. `schema` is
	 * `true` and `described` is `false` when the matcher can't be described, like a `satisfy`
	 * predicate, or a format under `not`: the schema then accepts any value.
	 * @internal
	 */
	public jsonSchemaFor(type: JsonValueType): {schema: JsonRule; described: boolean} {
		if (!this.argsValid) {
			return {schema: false, described: true};
		}

		const json = this.json ? this.json(type) : null;
		if (json === null) {
			return {schema: true, described: false};
		}

		if (json.unsupported === true) {
			return {schema: false, described: true};
		}

		if (this.flags.invertResult !== true) {
			return {schema: json.schema, described: true};
		}

		// The opposite of a looser schema is a stricter one, so only an exact one can be inverted.
		if (!json.exact) {
			return {schema: true, described: false};
		}

		return {schema: json.not ?? jsonNot(json.schema), described: true};
	}

	private test(value: unknown): boolean {
		// Checked before `applyMods` so `not` can't turn these into a pass.
		if (!this.argsValid || (this.supports && !this.supports(value))) {
			return false;
		}

		return this.applyMods(this.predicate(value)) === true;
	}
}

/**
 * Reason given by an exception a matcher threw, for failure messages.
 */
function matcherErrorReason(e: unknown): string {
	if (e instanceof Error) {
		return e.message;
	}

	return typeof e === 'string' ? e : `threw a non-Error value (${valueTypeLabel(e)})`;
}
