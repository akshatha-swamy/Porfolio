/** Calls `close` when the visitor presses Escape or clicks anywhere outside the given elements. */
export function onDismiss(inside: Element[], close: () => void) {
	addEventListener('pointerdown', (event) => {
		if (!inside.some((element) => element.contains(event.target as Node))) close();
	});
	addEventListener('keydown', (event) => {
		if (event.key === 'Escape') close();
	});
}
