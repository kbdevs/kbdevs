// The brand bold as pixels, in three sizes. A name becomes a list of lit points in its own box.
import { readFileSync } from 'node:fs';

const SIZES = JSON.parse(
	readFileSync(new URL('../assets/lettering.json', import.meta.url), 'utf8'),
);

function set(text, size) {
	const { baseline, glyphs, kern } = SIZES[size];
	const points = [];
	let x = 0,
		prev = '';
	for (const ch of text) {
		const g = glyphs[ch] ?? glyphs[ch.normalize('NFD')[0]];
		if (g === undefined) {
			x += baseline * 0.28;
			prev = '';
			continue;
		}
		x += kern[prev + ch] ?? 0;
		const left = Math.round(x + g.left);
		g.rows.forEach((runs, y) => {
			for (let i = 0; i < runs.length; i += 2)
				for (let n = 0; n < runs[i + 1]; n++) points.push([left + runs[i] + n, y]);
		});
		x += g.advance + 0.7;
		prev = ch;
	}
	const xs = points.map((p) => p[0]);
	const lo = xs.reduce((a, b) => Math.min(a, b), Infinity),
		hi = xs.reduce((a, b) => Math.max(a, b), -Infinity);
	return {
		baseline,
		points: points.map(([px, py]) => [px - lo, py]),
		width: points.length === 0 ? 0 : hi - lo + 1,
	};
}

// The first size that fits the room, or the last one if none does.
export function lettering(text, sizes, room = Infinity) {
	let best;
	for (const size of sizes) {
		best = set(text, size);
		if (best.width <= room) break;
	}
	return best;
}
