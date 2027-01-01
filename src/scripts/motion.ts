/** Page motion copied from the Framer project. Component-only motion lives in each component. */

const motionOn = document.documentElement.classList.contains('motion');

/** Distance from the top of the page, ignoring transforms. */
function pageTop(element: HTMLElement) {
	let top = 0;
	for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
		top += node.offsetTop;
	}
	return top;
}

/** Sections animate in, and back out when they leave the screen. */
function appearEffects() {
	document.querySelectorAll<HTMLElement>('[data-appear]').forEach((element) => {
		// Watch the parent: it stays put while the element itself moves.
		const parent = element.parentElement!;
		const wanted = element.dataset.appear === 'left' ? 0.5 : 0;
		const threshold = Math.min(wanted, (wanted * innerHeight) / parent.offsetHeight);
		new IntersectionObserver(
			([entry]) => element.classList.toggle('in-view', entry.isIntersecting),
			{ threshold }
		).observe(parent);
	});
}

/** Project cards shrink and lift as they scroll away. */
function shrinkOnScroll() {
	const cards = [...document.querySelectorAll<HTMLElement>('[data-shrink]')];
	if (!cards.length) return;
	let ranges: { start: number; end: number }[] = [];

	const measure = () => {
		const tops = cards.map(pageTop);
		const end = tops[tops.length - 1] + cards[cards.length - 1].offsetHeight;
		// In Framer the first card has its own trigger; the others share the second card's.
		ranges = cards.map((_, i) => ({ start: i === 0 ? tops[0] - 220 : tops[1] - 206, end }));
		update();
	};

	const update = () => {
		// The page can scroll before the first measurement.
		if (!ranges.length) return;
		cards.forEach((card, i) => {
			const { start, end } = ranges[i];
			const progress = Math.min(Math.max((scrollY - start) / (end - start), 0), 1);
			card.style.scale = String(1 - (1 - Number(card.dataset.shrink)) * progress);
			card.style.translate = `0 ${Number(card.dataset.lift) * progress}px`;
		});
	};

	let queued = false;
	addEventListener(
		'scroll',
		() => {
			if (queued) return;
			queued = true;
			requestAnimationFrame(() => {
				queued = false;
				update();
			});
		},
		{ passive: true }
	);
	new ResizeObserver(measure).observe(document.body);
}

/** Replaces the mouse pointer over `data-cursor` elements. */
function customCursor() {
	if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
	document.documentElement.classList.add('custom-cursor');

	const cursor = document.createElement('div');
	cursor.className = 'cursor';
	cursor.setAttribute('aria-hidden', 'true');
	cursor.textContent = 'Click';
	document.body.append(cursor);

	const setType = (target: Element | null) => {
		const type = target?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor;
		if (type) cursor.dataset.type = type;
		else delete cursor.dataset.type;
	};

	let x = 0;
	let y = 0;
	// What is under a still mouse changes when the page scrolls or a click switches painting on or off.
	const refresh = () => requestAnimationFrame(() => setType(document.elementFromPoint(x, y)));
	addEventListener('scroll', refresh, { passive: true });
	addEventListener('click', refresh);

	addEventListener('pointermove', (event) => {
		({ clientX: x, clientY: y } = event);
		setType(event.target as Element);
		cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px) translate(-50%, -50%)`;
	});
	document.documentElement.addEventListener('pointerleave', () => setType(null));
}

/** `data-drag` elements can be thrown around and spring back to their place. */
function dragAndSnapBack() {
	document.querySelectorAll<HTMLElement>('[data-drag]').forEach((element) => {
		let from: { x: number; y: number } | null = null;

		element.addEventListener('pointerdown', (event) => {
			// On touch screens, leave the gesture to page scrolling.
			if (event.pointerType === 'touch' || event.button !== 0) return;
			from = { x: event.clientX, y: event.clientY };
			element.setPointerCapture(event.pointerId);
			element.classList.add('dragging');
		});
		element.addEventListener('pointermove', (event) => {
			if (from) element.style.translate = `${event.clientX - from.x}px ${event.clientY - from.y}px`;
		});
		const release = () => {
			from = null;
			element.classList.remove('dragging');
			element.style.translate = '';
		};
		element.addEventListener('pointerup', release);
		element.addEventListener('pointercancel', release);
	});
}

if (motionOn) {
	appearEffects();
	shrinkOnScroll();
	customCursor();
}
dragAndSnapBack();
