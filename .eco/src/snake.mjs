// The snake's route through a year of contributions, and how it is drawn.
import { HEAD, SEASON } from './sprites.mjs';

// It wears what it eats, one shade brighter than the trees so it stands out from them.
const worn = ([h, b, s]) =>
	({
		10: [10, 9, 8],
		17: [18, 17, 16],
		18: [25, 18, 17],
		23: [24, 22, 21],
		24: [25, 24, 17],
		25: b === 24 ? [25, 23, 22] : [25, 18, 17],
	})[h] ?? [h, b, s];
const START = worn(SEASON[7]);

// Grid steps from a to b: across first, then up or down, one cell at a time.
function walk([c, r], [tc, tr]) {
	const out = [];
	while (c !== tc) out.push([(c += Math.sign(tc - c)), r]);
	while (r !== tr) out.push([c, (r += Math.sign(tr - r))]);
	return out;
}

// It enters mid-left and eats the nearest tree, but never gets more than two weeks past the oldest
// one standing, so it does not have to cross bare ground to go back for a straggler.
const AHEAD = 2;
export function route(days, cols) {
	const left = new Set(days.filter((d) => d.count > 0));
	const steps = [[-4, 3], ...walk([-4, 3], [-1, 3])];
	const eaten = new Map();
	const meal = [];
	let pos = [-1, 3],
		colours = START;
	while (left.size > 0) {
		const oldest = Math.min(...[...left].map((d) => d.col));
		let best,
			least = Infinity;
		for (const d of left) {
			const far = Math.abs(d.col - pos[0]) + Math.abs(d.row - pos[1]);
			if (d.col <= oldest + AHEAD && far < least) [least, best] = [far, d];
		}
		for (const step of walk(pos, [best.col, best.row])) {
			meal[steps.length] = colours;
			steps.push(step);
		}
		pos = [best.col, best.row];
		colours = worn(SEASON[+best.date.slice(5, 7)]);
		meal[steps.length - 1] = colours;
		eaten.set(best, steps.length - 1);
		left.delete(best);
	}
	// Out over the right edge, tail and all.
	for (const step of walk(pos, [cols + 22, pos[1]])) {
		meal[steps.length] = colours;
		steps.push(step);
	}
	return { steps, eaten, colourAt: (k) => meal[Math.max(0, k)] ?? START };
}

const SHORTEST = 7,
	LONGEST = 17;

export function drawSnake(canvas, { steps, colourAt }, k, eatenShare, at, frame) {
	if (k < 0) return;
	const length = Math.round(SHORTEST + (LONGEST - SHORTEST) * eatenShare);
	const cells = [];
	for (let j = Math.min(length, k); j >= 0; j--)
		if (k - j < steps.length) cells.push({ k: k - j, j, xy: at(...steps[k - j]) });
	if (cells.length === 0) return;
	// Every pixel along the body, tail first, so the head lies on top.
	const body = [];
	cells.forEach((cell, n) => {
		const [x, y] = cell.xy,
			[px, py] = n === 0 ? cell.xy : cells[n - 1].xy;
		const reach = Math.max(Math.abs(x - px), Math.abs(y - py), 1);
		const r = cell.j >= length - 1 ? 1 : 2;
		for (let i = 1; i <= reach; i++)
			body.push({
				band: cell.k % 3 === 0,
				c: colourAt(cell.k),
				r,
				x: Math.round(px + ((x - px) * i) / reach),
				y: Math.round(py + ((y - py) * i) / reach),
			});
	});
	const block = (x, y, r, c) => {
		for (let j = -r; j <= r; j++)
			for (let i = -r; i <= r; i++)
				if (r < 2 || Math.abs(i) + Math.abs(j) < 2 * r) canvas.set(x + i, y + j, c);
	};
	for (const p of body) block(p.x, p.y, p.r + 1, 2);
	for (const p of body) block(p.x, p.y, p.r, p.c[2]);
	for (const p of body)
		block(p.x - (p.r > 1 ? 1 : 0), p.y - 1, Math.max(0, p.r - 1), p.c[p.band ? 2 : 1]);
	for (const p of body) if (p.r > 1) canvas.set(p.x - 1, p.y - 1, p.c[p.band ? 1 : 0]);

	if (k >= steps.length) return;
	const [c, r] = steps[k],
		[pc, pr] = steps[Math.max(0, k - 1)];
	const facing = c > pc || k === 0 ? 'right' : c < pc ? 'left' : r < pr ? 'up' : 'down';
	const rows = HEAD[facing],
		[x, y] = at(c, r),
		[hi, base, lo] = colourAt(k);
	const left = x - (rows[0].length >> 1),
		top = y - (rows.length >> 1);
	for (const [dx, dy] of [
		[-1, 0],
		[1, 0],
		[0, -1],
		[0, 1],
	])
		canvas.sprite(rows, left + dx, top + dy, { b: 2, e: 2, h: 2, s: 2, w: 2 });
	canvas.sprite(rows, left, top, { b: base, e: 1, h: hi, s: lo, w: 10 });
	if (frame % 24 < 5) {
		const [dx, dy] = { down: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1] }[facing];
		for (let i = 4; i < 6; i++) canvas.set(x + dx * i, y + dy * i, 21);
	}
}
