import type {BlockFlags} from '../block/flags';
import {type Primitive} from '@toreda/shared-types';
import {type Predicate} from '../predicate';
import {booleanValue} from '../boolean/value';
import {stringValue} from '../string/value';
import {type Verifier} from '../verifier';
import {verifierResult} from '../verifier/result';
import {matcherMkId} from './id';
import {type MatcherData} from './data';
import {Tracer} from '../tracer';
import {type VerifierCheck, verifierCheckReport} from '../verifier/check';
import {type VerifierFlags} from '../verifier/flags';
import Defaults from '../defaults';
import {type ReportResult} from '../result';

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
	private readonly supports?: (value: unknown) => boolean;

	constructor(matcherId: number, data: MatcherData) {
		this.predicate = data.fn;
		this.argsValid = data.argsValid !== false;
		this.supports = data.supports;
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

		try {
			ctx.outcome = this.test(value) ? 'pass' : 'fail';
		} catch (e: unknown) {
			const msg = e instanceof Error ? e.message : 'nonerr_type';

			errorCode = `exception: ${msg}`;
			ctx.outcome = 'error';
		}

		if (ctx.outcome !== 'pass') {
			const valueLabel =
				stringValue(Defaults.Verifier.ValueLabel, flags?.valueLabel) ?? Defaults.Verifier.ValueLabel;
			// Value is passed in, not stored in the tracer, because concurrent calls share the tracer.
			const failed = this.tracer.explain({objName: valueLabel, value: value});
			ctx.failedMatchers.push(this.argsValid ? failed : `${failed} (invalid arguments)`);
		}

		return {result: ctx, errorCode: errorCode};
	}

	private test(value: unknown): boolean {
		// Checked before `applyMods` so `not` can't turn these into a pass.
		if (!this.argsValid || (this.supports && !this.supports(value))) {
			return false;
		}

		return this.applyMods(this.predicate(value)) === true;
	}
}
