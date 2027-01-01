/**
 * Add every item of `items` to the end of `target`, in order. Use it in place of
 * `target.push(...items)` for lists whose size depends on input: spreading passes each item as
 * an argument, and a list of more than about 100,000 items exceeds the call stack.
 * @param target		List to add to. Changed in place.
 * @param items			Items to add.
 */
export function arrayAppend<ItemT>(target: ItemT[], items: readonly ItemT[]): void {
	for (const item of items) {
		target.push(item);
	}
}
