
import {type Html5Tag} from '../../html5/tag';
import {html5Tags} from '../../html5/tags';

/**
 * Determine if value is an HTML5 tag name. Letter case is ignored. Names with
 * surrounding whitespace don't match.
 * @param			value
 *
 * @category Matcher Predicate Functions
 */
export function isHtml5Tag(value: unknown): value is Html5Tag {
	if (typeof value !== 'string') {
		return false;
	}

	return html5Tags.has(value.toLowerCase());
}
