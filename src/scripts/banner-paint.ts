/** Painting on the banner: the paint brush picks up and puts down a brush, and each stroke vanishes by itself. */

const STAY = 10_000;
const FADE = 600;
const BRUSH_SIZE = 12;
/** Each stroke takes the next color. */
const COLORS = ['#5FA83B', '#E4572E', '#F2B134', '#2E86AB', '#8E5858', '#D35D9C', '#6C4AB6'];

interface Stroke {
	color: string;
	points: { x: number; y: number }[];
	/** When the brush was lifted. Unset while still painting. */
	end?: number;
}

export function setUpBannerPaint() {
	const canvas = document.querySelector<HTMLCanvasElement>('[data-paint-canvas]');
	const toggle = document.querySelector<HTMLButtonElement>('[data-paint-toggle]');
	const hint = document.querySelector<HTMLElement>('[data-paint-hint]');
	const context = canvas?.getContext('2d');
	if (!canvas || !toggle || !hint || !context) return;

	let strokes: Stroke[] = [];
	let current: Stroke | null = null;
	let colorIndex = 0;
	let painting = false;
	let startScroll = 0;
	let running = false;
	let changed = false;

	const resize = () => {
		canvas.width = canvas.clientWidth * devicePixelRatio;
		canvas.height = canvas.clientHeight * devicePixelRatio;
		draw(performance.now());
	};

	const draw = (now: number) => {
		context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
		context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
		context.lineWidth = BRUSH_SIZE;
		context.lineCap = context.lineJoin = 'round';
		for (const { color, points, end } of strokes) {
			const left = end === undefined ? FADE : end + STAY + FADE - now;
			context.globalAlpha = Math.min(Math.max(left / FADE, 0), 1);
			context.strokeStyle = color;
			context.beginPath();
			context.moveTo(points[0].x, points[0].y);
			// Curves through the middle of each pair of points, so fast strokes stay smooth.
			for (let i = 1; i < points.length - 1; i++) {
				const [a, b] = [points[i], points[i + 1]];
				context.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
			}
			const last = points[points.length - 1];
			context.lineTo(last.x, last.y);
			context.stroke();
		}
	};

	/** Runs only while there is paint on the banner. */
	const frame = () => {
		const now = performance.now();
		const count = strokes.length;
		strokes = strokes.filter(({ end }) => end === undefined || now < end + STAY + FADE);
		const fading = strokes.some(({ end }) => end !== undefined && now > end + STAY);
		if (changed || fading || strokes.length !== count) draw(now);
		changed = false;
		running = strokes.length > 0;
		if (running) requestAnimationFrame(frame);
	};

	const addPoint = (event: PointerEvent) => {
		const box = canvas.getBoundingClientRect();
		current!.points.push({ x: event.clientX - box.left, y: event.clientY - box.top });
		changed = true;
	};

	const lift = () => {
		if (current) current.end = performance.now();
		current = null;
	};

	const setPainting = (on: boolean) => {
		painting = on;
		if (!on) lift();
		startScroll = scrollY;
		canvas.classList.toggle('painting', on);
		toggle.setAttribute('aria-pressed', String(on));
		toggle.dataset.cursor = on ? 'brush' : 'click';
		hint.textContent = on ? 'Paint anything! It vanishes after 10 seconds. Tap the brush again to stop.' : '';
	};

	toggle.addEventListener('click', () => setPainting(!painting));

	canvas.addEventListener('pointerdown', (event) => {
		if (!painting || current || event.button !== 0) return;
		canvas.setPointerCapture(event.pointerId);
		current = { color: COLORS[colorIndex++ % COLORS.length], points: [] };
		strokes.push(current);
		addPoint(event);
		if (!running) {
			running = true;
			requestAnimationFrame(frame);
		}
	});
	canvas.addEventListener('pointermove', (event) => {
		if (!current || !canvas.hasPointerCapture(event.pointerId)) return;
		const events = event.getCoalescedEvents?.() ?? [];
		(events.length ? events : [event]).forEach(addPoint);
	});
	canvas.addEventListener('lostpointercapture', lift);

	addEventListener(
		'scroll',
		() => {
			if (painting && Math.abs(scrollY - startScroll) > 4) setPainting(false);
		},
		{ passive: true }
	);
	addEventListener('keydown', (event) => {
		if (painting && event.key === 'Escape') setPainting(false);
	});
	new ResizeObserver(resize).observe(canvas);
}
