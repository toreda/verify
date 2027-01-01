/**
 * Members of a type spec: `['string', 'null']` for the union `'string | null'`, or the spec
 * itself when it has no `|`. Union members are trimmed, so spaces around `|` are optional. A
 * spec without `|` is left as written. Returns `null` when `spec` isn't a string.
 * @param spec		Type spec, or union of type specs.
 */
export function typeSpecMembers(spec: unknown): string[] | null {
	if (typeof spec !== 'string') {
		return null;
	}

	return spec.includes('|') ? spec.split('|').map((member) => member.trim()) : [spec];
}
