/** Opens the design process: the steps fly out of the folder one by one, and back in when it closes. */
import { onDismiss } from './dismiss';

/** Time between one step and the next. */
const STAGGER = 260;

export function setUpDesignProcess() {
	const panel = document.querySelector<HTMLElement>('[data-process]');
	const button = document.querySelector<HTMLButtonElement>('[data-process-toggle]');
	if (!panel || !button) return;
	const icons = [...panel.querySelectorAll<HTMLElement>('[data-process-icon]')];
	const texts = [...panel.querySelectorAll<HTMLElement>('[data-process-text]')];
	const animated = document.documentElement.classList.contains('motion');
	let open = false;

	/** Where an icon sits while it is still inside the folder. */
	const inFolder = (icon: HTMLElement) => {
		const [from, to] = [button.getBoundingClientRect(), icon.getBoundingClientRect()];
		const x = from.x + from.width / 2 - (to.x + to.width / 2);
		const y = from.y + from.height / 2 - (to.y + to.height / 2);
		return { translate: `${x}px ${y}px`, scale: 0.2, opacity: 0 };
	};

	const setOpen = (on: boolean) => {
		if (on === open) return;
		open = on;
		button.setAttribute('aria-expanded', String(on));
		[...icons, ...texts].forEach((element) => element.getAnimations().forEach((animation) => animation.cancel()));
		panel.classList.toggle('open', on);
		if (!animated) return;

		icons.forEach((icon, i) => {
			const start = inFolder(icon);
			const rest = { translate: '0 0', scale: 1, opacity: 1 };
			if (on) {
				const delay = 150 + i * STAGGER;
				icon.animate([start, { opacity: 1, offset: 0.25 }, rest], {
					duration: 650,
					delay,
					easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)',
					fill: 'backwards'
				});
				texts[i].animate({ opacity: [0, 1] }, { duration: 250, delay: delay + 350, fill: 'backwards' });
			} else {
				icon.animate([rest, start], { duration: 250, easing: 'ease-in' });
			}
		});
	};

	button.addEventListener('click', () => setOpen(!open));
	onDismiss([panel, button], () => setOpen(false));
}
