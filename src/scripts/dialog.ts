interface DialogHooks {
	/** Runs before the dialog shows, for loading what it needs. */
	prepare?: () => Promise<void>;
	opened: () => void;
	closed?: () => void;
}

/** Connects a `Dialog` to the buttons that open it (`data-opens={id}`). */
export function setUpDialog(id: string, { prepare, opened, closed }: DialogHooks) {
	const dialog = document.querySelector<HTMLDialogElement>(`#${id}`);
	if (!dialog) return;
	dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
	if (closed) dialog.addEventListener('close', closed);

	document.querySelectorAll<HTMLElement>(`[data-opens="${id}"]`).forEach((opener) => {
		let byMouse = false;
		opener.addEventListener('click', async (event) => {
			byMouse = event.detail > 0;
			await prepare?.();
			if (dialog.open) return;
			dialog.showModal();
			opened();
		});
		// Closing returns focus to the opener, which would leave its hover picture stuck for mouse users.
		dialog.addEventListener('close', () => {
			if (byMouse) opener.blur();
		});
	});
}
