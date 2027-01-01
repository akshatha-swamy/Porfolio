import { setUpDialog } from './dialog';

/** Sticky notes: pick some, write on them, and send them to the Google Sheet. */
export function setUpStickyNotes() {
	const dialog = document.querySelector<HTMLDialogElement>('#sticky-notes');
	if (!dialog) return;
	const form = dialog.querySelector('form')!;
	const thanks = dialog.querySelector<HTMLElement>('[data-thanks]')!;
	const status = form.querySelector<HTMLElement>('[data-status]')!;
	const send = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
	const notes = [...form.querySelectorAll<HTMLElement>('[data-note]')].map((element) => ({
		element,
		name: element.dataset.note!,
		text: element.querySelector('textarea')!,
		pick: element.querySelector('button')!
	}));

	let sending = false;

	const picked = () => notes.filter(({ element }) => element.classList.contains('picked'));

	const update = () => {
		const count = picked().length;
		status.textContent = count ? `${count} ${count === 1 ? 'note' : 'notes'} picked.` : 'No notes picked yet.';
		send.disabled = !count || sending;
	};

	const setPicked = ({ element, name, text, pick }: (typeof notes)[number], on: boolean) => {
		element.classList.toggle('picked', on);
		text.hidden = !on;
		pick.setAttribute('aria-pressed', String(on));
		pick.setAttribute('aria-label', `${on ? 'Remove' : 'Pick'} the ${name} note`);
		pick.querySelector('[data-sign]')!.textContent = on ? '×' : '+';
	};

	notes.forEach((note) =>
		note.pick.addEventListener('click', () => {
			if (sending) return;
			const on = !note.element.classList.contains('picked');
			setPicked(note, on);
			if (on) note.text.focus();
			update();
		})
	);

	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (sending || !picked().length) return;

		const message = {
			notes: picked().map(({ name, text }) => ({ color: name, text: text.value.trim() || 'Hi!' }))
		};
		sending = true;
		update();
		notes.forEach(({ text }) => (text.readOnly = true));
		status.textContent = 'Sending…';

		let sent = false;
		try {
			// A plain-text body, because Google Apps Script cannot answer the browser's check for JSON requests.
			const response = await fetch(form.dataset.endpoint!, {
				method: 'POST',
				body: JSON.stringify(message),
				signal: AbortSignal.timeout(30000)
			});
			sent = (await response.json()).ok === true;
		} catch {
			// Handled below: the notes stay in place so nothing written is lost.
		}

		sending = false;
		notes.forEach(({ text }) => (text.readOnly = false));
		update();
		if (!sent) {
			status.textContent = 'Sorry, your note didn’t go through. It’s still here, so please try again.';
			return;
		}

		notes.forEach((note) => {
			note.text.value = '';
			setPicked(note, false);
		});
		update();
		form.hidden = true;
		thanks.hidden = false;
		thanks.querySelector('h3')!.focus();
	});

	setUpDialog('sticky-notes', {
		// Coming back after sending shows a fresh board. Unsent notes are kept.
		opened: () => {
			thanks.hidden = true;
			form.hidden = false;
		}
	});
}
