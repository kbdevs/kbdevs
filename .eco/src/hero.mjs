// The hero: a year of contributions planted on the curve of the planet, under one teammate's sky.
import { CYCLE, REACH, drawAnimal } from './animals.mjs';
import { lettering } from './lettering.mjs';
import { Canvas, clamp, noise, rng, tone } from './pixels.mjs';
import { SKIES } from './skies.mjs';
import { drawSnake, route } from './snake.mjs';
import { LEAFY, PINE, SEASON, SPROUT, drawText, textWidth } from './sprites.mjs';

export const HERO_FPS = 25;
const TAU = Math.PI * 2;
const PITCH = 7,
	ROW = 8;
// Frames: the full forest, then the snake, then bare ground, then regrowth, then the forest again.
const HOLD = 26,
	GAP = 8,
	GROW = 58,
	REST = 26;

export function createHero(
	{ animal, cal, name, sky: skyName },
	{ W = 423, H = 212, weeks = Infinity } = {},
) {
	const cx = (W - 1) / 2,
		apex = 102,
		// The same drop at the edges at any width, so a phone sees the same curve.
		drop = 31,
		R = (cx * cx + drop * drop) / (2 * drop);
	const horizon = (x) => Math.round(apex + R - Math.sqrt(R * R - (x - cx) ** 2));
	const sky = SKIES[skyName]({ H, R, W, apex, cx, horizon });
	// Feet go one row into the grass. The two rows above it are the bright rim, which can vanish into
	// a bright sky and leave an animal standing on nothing.
	const floor = (x) => horizon(clamp(Math.round(x), 0, W - 1)) + 3;

	// ---- The forest: a tree for every day with a contribution, taller on this person's busier days.
	const cols = Math.min(cal.cols, weeks),
		skip = cal.cols - cols;
	const days = cal.days.filter((d) => d.col >= skip).map((d) => ({ ...d, col: d.col - skip }));
	const x0 = Math.round((W - cols * PITCH) / 2) + (PITCH >> 1);
	const at = (c, r) => {
		const x = x0 + c * PITCH;
		return [x, horizon(clamp(x, 0, W - 1)) + 8 + r * ROW];
	};
	const counts = cal.days.filter((d) => d.count > 0).map((d) => d.count);
	const rank = (n) => counts.filter((c) => c <= n).length / counts.length;
	const size = (n) => [0.22, 0.5, 0.78, 0.95].filter((cut) => rank(n) > cut).length;
	const path = route(days, cols);
	const run = path.steps.length,
		full = HOLD + run + GAP + GROW + REST,
		count = full + (full % 2);
	const random = rng(29);
	const trees = days
		.filter((d) => d.count > 0)
		.map((d) => {
			const [x, y] = at(d.col, d.row);
			return {
				back: HOLD + run + GAP + Math.round((d.col / cols) * GROW + random() * 5),
				colours: SEASON[+d.date.slice(5, 7)],
				gone: HOLD + path.eaten.get(d),
				kind: random() < 0.3 ? PINE : LEAFY,
				leaves: Array.from({ length: 4 }, () => [random() * 2.4 - 1.2, -random() * 1.5 - 0.3]),
				size: size(d.count),
				x,
				y: y + 3,
				row: d.row,
			};
		})
		.toSorted((a, b) => a.row - b.row || a.x - b.x);

	// ---- Everything that never changes: the lie of the land, the glints on the sea, the words.
	const rough = noise(5),
		coast = noise(9);
	const ground = new Float32Array(W * H),
		land = new Uint8Array(W * H);
	for (let x = 0; x < W; x++)
		for (let y = horizon(x) + 1; y < H; y++) {
			const d = y - horizon(x),
				k = y * W + x;
			const shore = 70 + 15 * (coast(x / 34, 3.3) - 0.5) + 8 * (coast(x / 9, 7.7) - 0.5);
			const streak = rough((x + d * 1.7) / 17, (d - x * 0.16) / 7);
			land[k] = d < shore ? 1 : 0;
			ground[k] =
				d < shore
					? 0.09 + 0.2 * streak + 0.42 * Math.exp(-d / 7)
					: 0.05 + 0.24 * streak * Math.exp(-(d - shore) / 26);
		}
	const title = lettering(name, ['large', 'medium', 'small'], W - 60);
	const titleX = Math.round((W - title.width) / 2),
		titleY = 70 - title.baseline;
	const caption = `${cal.total.toLocaleString('en-US')} contributions in the last year`;
	const captionX = Math.round((W - textWidth(caption)) / 2),
		captionY = H - 21;
	const glints = Array.from({ length: Math.round(W / 9) }, () => ({
		long: 1 + Math.floor(random() * 3),
		phase: random(),
		speed: 4 + Math.floor(random() * 5),
		x: Math.floor(random() * W),
		y: H - 4 - Math.floor(random() * 34),
	})).filter(
		(g) =>
			g.y < captionY - 4 || g.y > captionY + 10 || g.x < captionX - 8 || g.x > W - captionX + 6,
	);

	function draw(i) {
		const canvas = new Canvas(W, H);
		// The sky, sea and letters move on every other frame. Between those, only the small area
		// around the snake and the animal changes, which halves what a browser has to redraw.
		const calm = i - (i % 2),
			u = calm / count;
		sky.paint(canvas, u, calm);

		for (let x = 0; x < W; x++) {
			const top = horizon(x),
				lit = sky.light(x, u);
			for (let y = top + 1; y < H; y++) {
				const k = y * W + x,
					d = y - top;
				if (d <= 2) canvas.px[k] = sky.rim[d - 1];
				else if (land[k] === 1)
					canvas.px[k] = tone(sky.land, ground[k] + lit * Math.exp(-d / 40), x, y);
				else canvas.px[k] = tone(sky.sea, ground[k], x, y);
			}
		}
		for (const g of glints) {
			if (land[g.y * W + g.x] === 1) continue;
			const shine = Math.sin(TAU * (g.speed * u + g.phase));
			if (shine > 0.72) canvas.rect(g.x, g.y, shine > 0.9 ? g.long + 1 : g.long, 1, sky.glint);
		}

		// Someone strolls the whole horizon once a loop, in whole strides so the feet never slide.
		const span = W + REACH[animal] + 12,
			walked = (i / count + 0.24) % 1;
		const ax = Math.round(walked * span - REACH[animal] / 2 - 6);
		drawAnimal(canvas, animal, ax, floor, walked * Math.round(span / CYCLE[animal]));

		// The name. Light runs through the letters like water.
		if (sky.shadow !== undefined)
			for (const [px, py] of title.points)
				canvas.rect(titleX + px + 1, titleY + py + 1, 1, 2, sky.shadow);
		for (const [px, py] of title.points) {
			const x = titleX + px,
				y = titleY + py;
			const flow =
				Math.sin(
					TAU * (px / 150 + py / 95 - 3 * u) + 1.4 * Math.sin(TAU * (px / 110 - py / 60 + 2 * u)),
				) *
					0.5 +
				Math.sin(TAU * (px / 67 - py / 80 - 5 * u)) * 0.18;
			canvas.set(
				x,
				y,
				tone(
					sky.letters,
					0.66 + 0.5 * flow - 0.22 * ((py - title.baseline / 2) / title.baseline),
					x,
					y,
				),
			);
		}

		for (const t of trees)
			if (i >= t.gone && i < t.back + 3) canvas.rect(t.x - 1, t.y - 1, 3, 1, 11);
		for (const t of trees) {
			const age = i - t.back;
			if (i >= t.gone && age < 0) continue;
			const rows =
				i < t.gone || age > 8
					? t.kind[t.size]
					: age < 3
						? SPROUT[0]
						: age < 6
							? SPROUT[1]
							: t.kind[Math.max(0, t.size - 1)];
			const left = t.x - (rows[0].length >> 1),
				top = t.y - rows.length;
			const [h, b, s, d] = t.colours;
			canvas.rect(t.x - 2, t.y - 1, 5, 1, 11);
			for (const [dx, dy] of [
				[-1, 0],
				[1, 0],
				[0, -1],
			])
				canvas.sprite(rows, left + dx, top + dy, { b: 12, d: 12, h: 12, s: 12 });
			canvas.sprite(rows, left, top, { b, d, h, s, t: 19 });
			if (i >= t.gone && age >= 5 && age < 9) {
				canvas.set(t.x, top - 2, 25);
				if (age < 8) for (const dx of [-1, 1]) canvas.set(t.x + dx, top - 2, 17);
			}
		}

		const k = i - HOLD;
		if (k >= 0 && k < run + GAP) {
			const eaten = trees.reduce((n, t) => n + (i >= t.gone ? 1 : 0), 0);
			drawSnake(canvas, path, k, eaten / trees.length, at, i);
		}
		for (const t of trees) {
			const age = i - t.gone;
			if (age < 0 || age > 7) continue;
			t.leaves.forEach(([vx, vy], n) =>
				canvas.set(
					Math.round(t.x + vx * age * 1.3),
					Math.round(t.y - 5 + vy * age + 0.16 * age * age),
					t.colours[n % 3],
				),
			);
		}

		drawText(canvas, caption, captionX, captionY, 9);
		canvas.round();
		return canvas;
	}
	return { W, H, count, draw };
}
