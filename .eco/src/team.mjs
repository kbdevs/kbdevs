// The team strip: one planet from dawn to night. Everybody walks in their own hour while the ground
// turns under them. It is painted as one picture, then cut into a slice per person so each links home.
import { CYCLE, drawAnimal } from './animals.mjs';
import { lettering } from './lettering.mjs';
import { Canvas, clamp, noise, rng, smooth, tone } from './pixels.mjs';
import { SKIES } from './skies.mjs';
import { LEAFY, PINE, drawText, textWidth } from './sprites.mjs';

export const STRIP_FPS = 12.5;
const COUNT = 128;

const FLAME = ['..a..', '.aa..', '.aba.', 'abbaa', 'abcba', '.bcb.'];
const TREE = ['.hb.', 'hbbs', 'bbss', '.ss.', '.t..', '.t..'];

// A finer grid than the sky's own, so two skies can melt into each other without beating.
const FINE = Array.from({ length: 64 }, (_, i) => {
	let v = 0;
	for (let b = 0; b < 3; b++) {
		const x = (i >> b) & 1,
			y = (i >> (3 + b)) & 1;
		v = (v << 2) | ((x ^ y) << 1) | y;
	}
	return (v + 0.5) / 64;
});

export function createStrip(team, { W = 423 } = {}) {
	const n = team.length,
		tile = W / n,
		// Everyone's name in the same size, the largest that fits them all.
		names = ['small', 'tiny']
			.map((size) => team.map((m) => lettering(m.name, [size])))
			.find((set) => set.every((name) => name.width <= tile - 12)),
		// With no room for big names (a phone, or a larger team), everything goes in small type.
		tight = names === undefined,
		H = tight ? 102 : 99 + names[0].baseline,
		cx = (W - 1) / 2,
		drop = tight ? 9 : 13,
		R = (cx * cx + drop * drop) / (2 * drop),
		apex = 55;
	const middle = (j) => tile * (j + 0.5);
	const horizon = (x) => Math.round(apex + R - Math.sqrt(R * R - (x - cx) ** 2));
	const skies = team.map((m, j) =>
		SKIES[m.sky]({ H, R, W, apex, cx, horizon }, { room: tile, x: middle(j) }),
	);

	// Which sky each pixel shows. Halfway between two people it is an even weave of both.
	const owner = new Uint8Array(W * H);
	for (let y = 0; y < H; y++)
		for (let x = 0; x < W; x++) {
			const at = clamp((x + 0.5) / tile - 0.5, 0, n - 1),
				j = Math.min(n - 1, Math.floor(at)),
				mixed = smooth(clamp((at - j - 0.14) / 0.72));
			owner[y * W + x] = Math.min(n - 1, mixed > FINE[((y & 7) << 3) | (x & 7)] ? j + 1 : j);
		}

	const rough = noise(5),
		random = rng(71);
	// The ground repeats twice around, so half a turn per loop is seamless.
	const turn = W / 2;
	const half = Array.from({ length: Math.round(W / 28) }, (_, i) => ({
		deep: 4 + random() * 6,
		kind: random() < 0.5 ? LEAFY[Math.floor(random() * 2)] : PINE[Math.floor(random() * 3)],
		x: i * 14 + random() * 7,
	}));
	const trees = [...half, ...half.map((t) => ({ ...t, x: t.x + turn }))].toSorted(
		(a, b) => a.deep - b.deep,
	);

	function draw(i) {
		const u = i / COUNT,
			calm = i - (i % 2);
		const canvas = new Canvas(W, H);
		// As in the hero, the skies move at half the pace of the animals.
		const layers = skies.map((sky) => {
			const layer = new Canvas(W, H);
			sky.paint(layer, calm / COUNT, calm * 2);
			return layer.px;
		});
		for (let y = 0; y < H; y++)
			for (let x = 0; x < W; x++) {
				const k = y * W + x,
					sky = skies[owner[k]],
					d = y - horizon(x);
				if (d <= 0) canvas.px[k] = layers[owner[k]][k];
				else if (d <= 2) canvas.px[k] = sky.rim[d - 1];
				else {
					const streak = rough((x + d * 1.7) / 19, (d - x * 0.12) / 7);
					const level =
						0.06 +
						0.15 * streak +
						0.4 * Math.exp(-d / 7) +
						sky.light(x, calm / COUNT) * Math.exp(-d / 22);
					canvas.px[k] = tone(sky.land, level, x, y);
				}
			}

		for (const t of trees) {
			const x = Math.round((((t.x - u * turn) % W) + W) % W),
				y = horizon(clamp(x, 0, W - 1)) + Math.round(t.deep),
				top = y - t.kind.length;
			const dark = team[owner[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)]].sky === 'night';
			// A tree leaving on the left is already arriving on the right.
			for (const left of [x - 2 - W, x - 2, x - 2 + W]) {
				if (left < -8 || left > W) continue;
				for (const [dx, dy] of [
					[-1, 0],
					[1, 0],
					[0, -1],
				])
					canvas.sprite(t.kind, left + dx, top + dy, { b: 12, d: 12, h: 12, s: 12 });
				canvas.sprite(
					t.kind,
					left,
					top,
					dark ? { b: 15, d: 13, h: 16, s: 14, t: 19 } : { b: 16, d: 14, h: 17, s: 15, t: 19 },
				);
			}
		}

		team.forEach((m, j) => {
			const mid = Math.round(middle(j)),
				ground = horizon(mid);
			drawAnimal(
				canvas,
				m.animal,
				mid,
				(x) => horizon(x) + 3,
				u * Math.round(turn / CYCLE[m.animal]) + j * 0.23,
			);
			const total = m.total.toLocaleString('en-US'),
				streak = String(m.streak);
			const centre = (wide) => Math.round(middle(j) - wide / 2);
			if (tight) {
				drawText(canvas, m.name, centre(textWidth(m.name)), ground + 15, 10);
				drawText(canvas, total, centre(textWidth(total)), ground + 28, 8);
				return;
			}
			for (const [px, py] of names[j].points)
				canvas.set(centre(names[j].width) + px, ground + 11 + py, 10);
			let x = centre(6 + textWidth(total) + 8 + 7 + textWidth(streak));
			const y = ground + 20 + names[j].baseline;
			canvas.sprite(TREE, x, y + 1, { b: 16, h: 17, s: 15, t: 19 });
			drawText(canvas, total, (x += 6), y, 9);
			canvas.sprite(FLAME, (x += textWidth(total) + 8), y + 1, { a: 21, b: 23, c: 25 });
			drawText(canvas, streak, x + 7, y, 9);
		});
		canvas.round();
		return canvas;
	}
	return { W, H, count: COUNT, draw };
}
