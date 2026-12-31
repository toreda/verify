/**
 * Determine if left and right are strictly equal without type coercion, like `===`. Returns
 * `false` when either value is `NaN`, because `NaN` isn't a usable value. Arrays are equal when
 * their items are equal by these rules, including nested arrays, so arrays with `NaN` items
 * aren't equal. Other objects, like `{}` and `Map`, are only equal to themselves.
 * @param			left
 * @param			right
 *
 * @category Matcher Predicate Functions
 */
export function equalTo(left: unknown, right: unknown): boolean {
	return valuesEqual(left, right, []);
}

/**
 * @param compared		Array pairs being compared by callers, used to stop at circular references.
 */
function valuesEqual(left: unknown, right: unknown, compared: [unknown[], unknown[]][]): boolean {
	// `NaN` is never equal to anything, including `NaN`. `===` already returns false for it.
	if (left === right) {
		return true;
	}

	if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
		return false;
	}

	// Arrays that contain themselves would recurse forever. A pair already being compared
	// is equal unless an item outside the cycle is different.
	if (compared.some(([l, r]) => l === left && r === right)) {
		return true;
	}

	compared.push([left, right]);
	for (let i = 0; i < left.length; i++) {
		if (!valuesEqual(left[i], right[i], compared)) {
			compared.pop();
			return false;
		}
	}
	compared.pop();

	return true;
}
