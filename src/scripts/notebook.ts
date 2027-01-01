/** Page turning: two pages side by side on wide screens, one page at a time on phones. */
import { setUpDialog } from './dialog';

const HALF_TURN = 280;

export function setUpNotebook() {
	const dialog = document.querySelector<HTMLDialogElement>('#notebook');
	if (!dialog) return;
	const pages = [...dialog.querySelectorAll<HTMLElement>('[data-page]')];
	const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('[data-turn]')];
	const counter = dialog.querySelector<HTMLElement>('[data-counter]')!;
	const wide = matchMedia('(min-width: 810px)');
	const animated = document.documentElement.classList.contains('motion');
	let first = 0;
	let turning = false;

	const perView = () => (wide.matches ? 2 : 1);
	const inView = () => pages.slice(first, first + perView());

	const settle = () => {
		// After a resize, a spread always starts on a left page.
		first -= first % perView();
		const visible = inView();
		pages.forEach((page) => (page.hidden = !visible.includes(page)));
		const last = first + visible.length;
		counter.textContent = visible.length > 1 ? `Pages ${first + 1} and ${last} of ${pages.length}` : `Page ${last} of ${pages.length}`;
		buttons.forEach((button) => {
			button.disabled = Number(button.dataset.turn) < 0 ? first === 0 : last === pages.length;
		});
	};

	/** Swings a page around the rings, above the others. */
	const swing = async (page: HTMLElement, from: number, to: number) => {
		page.hidden = false;
		page.style.zIndex = '2';
		const shade = (angle: number) => `brightness(${1 - Math.abs(angle) / 300})`;
		await page.animate(
			{ transform: [`rotateY(${from}deg)`, `rotateY(${to}deg)`], filter: [shade(from), shade(to)] },
			{ duration: HALF_TURN, easing: to === 0 ? 'ease-out' : 'ease-in' }
		).finished;
		page.style.zIndex = '';
	};

	const turn = async (direction: number) => {
		const target = first + direction * perView();
		if (turning || target < 0 || target >= pages.length) return;
		const old = inView();
		first = target;
		if (animated) {
			turning = true;
			const next = inView();
			if (perView() === 1) {
				if (direction > 0) {
					next[0].hidden = false;
					await swing(old[0], 0, -90);
				} else {
					await swing(next[0], -90, 0);
				}
			} else {
				// The page lifts to upright, then its other side comes down on the far half.
				const [lifted, landing] = direction > 0 ? [1, 0] : [0, 1];
				// The last spread has only a left page, opposite the bare cover.
				if (next[lifted]) next[lifted].hidden = false;
				await swing(old[lifted], 0, direction * -90);
				old[lifted].hidden = true;
				await swing(next[landing], direction * 90, 0);
			}
			turning = false;
		}
		settle();
	};

	buttons.forEach((button) =>
		button.addEventListener('click', async () => {
			await turn(Number(button.dataset.turn));
			// A button that just became disabled would lose the keyboard focus.
			if (button.disabled) buttons.find((other) => other !== button)!.focus();
		})
	);
	dialog.addEventListener('keydown', (event) => {
		if (event.key === 'ArrowRight') turn(1);
		if (event.key === 'ArrowLeft') turn(-1);
	});
	wide.addEventListener('change', settle);

	setUpDialog('notebook', {
		opened: () => {
			first = 0;
			settle();
			// Loads the pictures now, so no page turns up empty.
			dialog.querySelectorAll('img').forEach((image) => (image.loading = 'eager'));
		}
	});
}
