import {numberValue} from '../../number/value';
import {stringValue} from '../../string/value';
import {type PctLabelRoundMode} from './round/mode';

/**
 * Rounding Options
 *
 * @category Labels
 */
export interface PctLabelRound {
	/**
	 * Rounding Mode
	 *
	 * Math operation used for rounding. When set to 'none' the original value
	 * is returned unchanged.
	 *
	 * @remarks
	 * 	none	-		No rounding performed. Value returned as provided.
	 *  trunc	-		Truncates toward zero at `digits` precision, with no rounding.
	 * 	ceil	-		Apply ceil at `digits` precision.
	 * 	floor	-		Apply floor at `digits` precision.
	 * 	round			Apply round at `digits` precision.
	 *
	 * 	Unrecognized modes behave like 'none'.
	 */
	mode?: PctLabelRoundMode | null;
	/**
	 * Significant Digits
	 *
	 * Number of significant digits returned by the rounding operation,
	 * when rounding mode is not 'none' or undefined.
	 */
	digits?: number;
}

/**
 * Round a value to `init.digits` significant digits using `init.mode`, returning
 * the result as a string.
 *
 * @param value
 * @param init
 *
 * @category Labels
 */
export function pctLabelRound(value: number, init?: PctLabelRound): string {
	const mode = (stringValue('none', init?.mode) ?? 'none') as PctLabelRoundMode;
	const digits = numberValue(1, init?.digits) ?? 1;

	if (!init || mode === 'none') {
		return value.toString();
	}

	// `toFixed` throws a RangeError outside 0 - 100. Clamp to keep bad input from
	// escaping as an exception, and drop fractional digit counts.
	const places = Math.min(Math.max(Math.trunc(digits), 0), 100);
	// Scale so the rounding operation applies at `places` precision instead of
	// collapsing the value to an integer.
	const factor = Math.pow(10, places);

	switch (mode) {
		case 'ceil':
			return (Math.ceil(value * factor) / factor).toFixed(places);
		case 'floor':
			return (Math.floor(value * factor) / factor).toFixed(places);
		case 'round':
			return (Math.round(value * factor) / factor).toFixed(places);
		case 'trunc':
			return (Math.trunc(value * factor) / factor).toFixed(places);
		default:
			// Unrecognized mode. Return the value unchanged, matching 'none'.
			return value.toString();
	}
}
