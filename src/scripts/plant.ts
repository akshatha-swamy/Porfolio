/** Each click waters the plant: something new grows and the bubble shows the next line of the story. */

import { onDismiss } from './dismiss';

const POUR = 1700;
/** When the water has reached the soil. */
const SOAK = 900;
/** When the new leaf has mostly opened. */
const OPEN = 1900;

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

export function setUpPlant() {
	const story = document.querySelector<HTMLElement>('[data-plant-story]');
	const button = document.querySelector<HTMLButtonElement>('[data-plant-toggle]');
	if (!story || !button) return;
	const growth = [...button.querySelectorAll<SVGGElement>('[data-growth]')];
	const steps: string[] = JSON.parse(story.dataset.steps!);
	const contact = story.querySelector<HTMLElement>('[data-plant-contact]')!;
	const animated = document.documentElement.classList.contains('motion');
	let next = 0;
	let busy = false;

	const close = () => story.classList.remove('open');

	button.addEventListener('click', async () => {
		if (busy) return;
		busy = true;
		close();
		// Swaps the "Click" pill for the normal pointer, so it does not cover the growing leaf.
		delete button.dataset.cursor;
		if (next === steps.length) {
			next = 0;
			growth.forEach((part) => part.classList.remove('grown'));
		}
		if (animated) {
			button.classList.add('watering');
			setTimeout(() => button.classList.remove('watering'), POUR);
			await wait(SOAK);
		}
		growth[next].classList.add('grown');
		if (animated) await wait(OPEN - SOAK);

		const last = next === steps.length - 1;
		story.querySelector('[data-step]')!.textContent = steps[next];
		story.querySelector('[data-plant-hint]')!.textContent = last
			? ''
			: next === steps.length - 2
				? 'Water me once more for a surprise'
				: `Water me again (${next + 1} of ${steps.length - 1})`;
		contact.hidden = !last;
		story.classList.add('open');
		next++;
		busy = false;
		button.dataset.cursor = 'click';
	});

	contact.addEventListener('click', close);
	onDismiss([story, button], close);
}
