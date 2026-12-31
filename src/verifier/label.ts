
import Defaults from '../defaults';

/**
 * @category Verifiers
 */
export type VerifierLabel = 'value' | 'arg';

/**
 * @param label
 *
 * @category Verifiers
 */
export function verifierLabel(label?: VerifierLabel | string | null): VerifierLabel {
	if (!label) {
		return Defaults.Verifier.ValueLabel;
	}

	if (label !== 'arg' && label !== 'value') {
		return Defaults.Verifier.ValueLabel;
	}

	return label;
}
