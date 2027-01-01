/** Sends the cat to the middle of the screen with a kind message, then off the other side. */
import { messageDeck } from './random';

const messages = [
	'You’re doing better than you think!',
	'Your smile looks great today. Yes, I can see it!',
	'I ran all this way just to say you’re awesome.',
	'Good things are on their way to you. I sniffed them!',
	'You deserve a treat today. Me too, please.',
	'Somebody is lucky to have you. Meow!',
	'Take a deep breath. You’ve got this!',
	'You’re the cat’s whiskers!',
	'Tiny paws, big hug for you!',
	'Today is a purr-fect day to be you.',
	'Don’t forget to stretch. I do it all day!',
	'The world is nicer with you in it.'
];
const TALK = 4500;
/** Pixels per second. */
const SPEED = 520;

const LEFT = 'calc(-100% - 60px)';
const MIDDLE = 'calc(50vw - 50%)';
const RIGHT = 'calc(100vw + 60px)';

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

export function setUpRunningCat() {
	const cat = document.querySelector<HTMLElement>('[data-cat]');
	const button = document.querySelector<HTMLButtonElement>('[data-cat-toggle]');
	if (!cat || !button) return;
	const bubble = cat.querySelector<HTMLElement>('[data-cat-message]')!;
	const nextMessage = messageDeck(messages);
	const canRun = document.documentElement.classList.contains('motion');
	let busy = false;

	const run = async (from: string, to: string, easing: string) => {
		if (canRun) {
			cat.classList.add('running');
			const distance = innerWidth / 2 + cat.offsetWidth;
			const duration = Math.max((distance / SPEED) * 1000, 900);
			await cat.animate({ translate: [from, to] }, { duration, easing }).finished;
			cat.classList.remove('running');
		}
	};

	button.addEventListener('click', async () => {
		if (busy) return;
		busy = true;
		cat.classList.add('out');
		cat.style.translate = MIDDLE;
		await run(LEFT, MIDDLE, 'cubic-bezier(0.3, 0.3, 0.5, 1)');

		bubble.textContent = nextMessage();
		cat.classList.add('talking');
		await wait(TALK);
		cat.classList.remove('talking');
		if (canRun) await wait(250);

		// Puts it back on the left, ready for the next click, once the run off the right side ends.
		cat.style.translate = '';
		await run(MIDDLE, RIGHT, 'cubic-bezier(0.5, 0, 0.7, 0.7)');
		cat.classList.remove('out');
		busy = false;
	});
}
