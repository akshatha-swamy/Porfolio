/** Logo color quiz: pick the right hex code for each outlined logo. */

import { setUpDialog } from './dialog';
import { messageDeck, shuffle } from './random';

interface Logo {
	name: string;
	hex: string;
	path: string;
}

const happy = [
	'Yes! You nailed it. +1 point',
	'Spot on! What an eye for color. +1 point',
	'Woohoo! Exactly the right shade. +1 point',
	'Beautiful pick! The logo looks alive. +1 point',
	'Perfect match! You’re on a roll. +1 point',
	'Brilliant! Designers would be proud. +1 point'
];
const motivating = [
	'So close! The next one is yours.',
	'Don’t give up, every miss trains your eye.',
	'Shake it off, you’ve got this!',
	'Tricky one! Keep going, you’re learning.',
	'Good try! Great designers miss too.',
	'Keep your chin up, a comeback starts now.'
];

/** Converts to OKLab, where distance matches how different two colors look. */
function toOklab(hex: string) {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
	];
}

function difference(a: string, b: string) {
	const [x, y] = [toOklab(a), toOklab(b)];
	return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/** The right color plus three others that are all clearly different from each other. */
function pickOptions(answer: string, colors: string[]) {
	const options = [answer];
	for (const color of shuffle(colors)) {
		if (options.length === 4) break;
		if (options.every((option) => difference(option, color) > 0.12)) options.push(color);
	}
	return shuffle(options);
}

export function setUpColorGame() {
	const dialog = document.querySelector<HTMLDialogElement>('#color-game');
	if (!dialog) return;
	const find = <T extends Element = HTMLElement>(name: string) => dialog.querySelector<T>(`[data-${name}]`)!;

	const round = find('round');
	const result = find('result');
	const logo = find<SVGSVGElement>('logo');
	const path = logo.querySelector('path')!;
	const question = find('question');
	const message = find('message');
	const next = find<HTMLButtonElement>('next');
	const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('[data-option]')];
	const happyMessage = messageDeck(happy);
	const motivatingMessage = messageDeck(motivating);

	let logos: Logo[] = [];
	let queue: Logo[] = [];
	let choices: string[] = [];
	let index = 0;
	let points = 0;
	let correct = 0;

	const showPoints = () => (find('points').textContent = String(points));

	const showQuestion = () => {
		const { name, hex, path: shape } = queue[index];
		choices = pickOptions(hex, logos.map((item) => item.hex));

		find('progress').textContent = `Logo ${index + 1} of ${queue.length}`;
		question.textContent = `Which color is the ${name} logo?`;
		message.textContent = '';
		next.disabled = true;
		next.textContent = index === queue.length - 1 ? 'See my score' : 'Next logo';

		logo.classList.remove('answered');
		logo.style.removeProperty('--logo-fill');
		path.setAttribute('d', shape);
		// Crop to the drawing, so wide wordmarks are as readable as round icons.
		const box = path.getBBox();
		logo.setAttribute('viewBox', `${box.x} ${box.y} ${box.width} ${box.height}`);

		buttons.forEach((button, i) => {
			button.disabled = false;
			button.classList.remove('right', 'wrong');
			button.style.setProperty('--swatch', choices[i]);
			button.querySelector('[data-hex]')!.textContent = choices[i];
			button.querySelector('[data-mark]')!.textContent = '';
		});
		question.focus();
	};

	const answer = (picked: number) => {
		const { hex } = queue[index];
		const isRight = choices[picked] === hex;

		if (isRight) {
			points++;
			correct++;
			message.textContent = happyMessage();
		} else {
			const lost = points > 0;
			if (lost) points--;
			message.textContent = `${motivatingMessage()} It’s ${hex}.${lost ? ' −1 point' : ''}`;
		}
		showPoints();

		logo.classList.add('answered');
		logo.style.setProperty('--logo-fill', hex);
		buttons.forEach((button, i) => {
			button.disabled = true;
			const mark = button.querySelector('[data-mark]')!;
			if (choices[i] === hex) {
				button.classList.add('right');
				mark.textContent = '✓ Correct';
			} else if (i === picked) {
				button.classList.add('wrong');
				mark.textContent = '✕ Your pick';
			}
		});
		next.disabled = false;
		next.focus();
	};

	const showResult = () => {
		const share = correct / queue.length;
		const praise =
			share === 1
				? 'A perfect game! You know your brands inside out.'
				: share >= 0.75
					? 'Amazing! You have a real designer’s eye.'
					: share >= 0.4
						? 'Nice work! One more round and you’ll be even sharper.'
						: 'Great start! Every round trains your eye, so try again.';
		round.hidden = true;
		result.hidden = false;
		find('total').textContent = `${points} ${points === 1 ? 'point' : 'points'}`;
		find('summary').textContent = `You got ${correct} of ${queue.length} logos right. ${praise}`;
		find('total').focus();
	};

	const start = () => {
		queue = shuffle(logos);
		index = points = correct = 0;
		showPoints();
		round.hidden = false;
		result.hidden = true;
		showQuestion();
	};

	buttons.forEach((button, i) => button.addEventListener('click', () => answer(i)));
	next.addEventListener('click', () => {
		index++;
		if (index < queue.length) showQuestion();
		else showResult();
	});
	find('again').addEventListener('click', start);

	setUpDialog('color-game', {
		// Loaded on the first click, so the logos don't slow the page down.
		prepare: async () => {
			if (!logos.length) logos = (await import('../data/logos.json')).default;
		},
		opened: start
	});
}
