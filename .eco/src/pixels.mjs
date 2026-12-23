// A tiny indexed pixel canvas. Every colour is one of the EcoGPT dither palette's, and every shade
// between two of them is a fixed Bayer pattern, so shapes can move while the texture holds still.

const HEX = [
	'#000000', // 0: transparent
	'#04090c', // 1: space
	'#050f20',
	'#072044',
	'#0c3877',
	'#12539f',
	'#2279d7',
	'#42affd',
	'#67e5ff',
	'#c3fbff',
	'#ffffff', // 10
	'#041420',
	'#082637',
	'#073d4a',
	'#096155',
	'#0b8761',
	'#23bb75',
	'#5fe39b',
	'#bbffc3', // 18
	'#3e2340',
	'#8e3963',
	'#ec6d5a',
	'#ff9c51',
	'#ffcd64',
	'#fff48b',
	'#fffcd6', // 25
	'#3b2026', // 26: bark and fur, not in the charts
	'#6b3d30',
	'#96593a',
	'#c2834f',
	'#e6b67c', // 30
	'#3a4659', // 31: a wolf's coat
	'#64768b',
	'#9fb2c3',
	'#e3ecf3',
	'#a8481f', // 35: a tiger's coat
	'#e8772e',
	'#ffa552',
	'#253349', // 38: a rain cloud
];
export const PALETTE = HEX.map((h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16)));

export const BLUE = [2, 3, 4, 5, 6, 7, 8, 9];
export const GREEN = [11, 12, 13, 14, 15, 16, 17, 18];
export const WARM = [19, 20, 21, 22, 23, 24, 25];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const threshold = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

// The ramp colour for a level from 0 to 1 at this pixel.
export function tone(ramp, level, x, y) {
	const v = clamp(level, 0, 0.9999) * (ramp.length - 1);
	const i = Math.floor(v);
	return ramp[v - i > threshold(x, y) ? i + 1 : i];
}

export function rng(seed) {
	let s = seed >>> 0 || 1;
	return () => {
		s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

// Smooth value noise in 0..1.
export function noise(seed) {
	const hash = (x, y) => {
		let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647);
		h = Math.imul(h ^ (h >>> 13), 1274126177);
		return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
	};
	return (x, y) => {
		const xi = Math.floor(x),
			yi = Math.floor(y),
			u = smooth(x - xi),
			v = smooth(y - yi);
		return lerp(
			lerp(hash(xi, yi), hash(xi + 1, yi), u),
			lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
			v,
		);
	};
}

export class Canvas {
	constructor(w, h) {
		this.w = w;
		this.h = h;
		this.px = new Uint8Array(w * h);
	}
	set(x, y, c) {
		if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
	}
	get(x, y) {
		return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : 0;
	}
	rect(x, y, w, h, c) {
		for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
	}
	// Draws a text sprite. `colours` maps each letter to a palette index; anything else is clear.
	sprite(rows, x, y, colours, flip = false) {
		rows.forEach((row, j) => {
			for (let i = 0; i < row.length; i++) {
				const c = colours[row[flip ? row.length - 1 - i : i]];
				if (c !== undefined) this.set(x + i, y + j, c);
			}
		});
	}
	// Steps the four corners in, so the picture is a rounded card on any page colour.
	round(steps = [5, 3, 2, 1, 1]) {
		steps.forEach((n, j) => {
			for (let i = 0; i < n; i++) {
				this.set(i, j, 0);
				this.set(this.w - 1 - i, j, 0);
				this.set(i, this.h - 1 - j, 0);
				this.set(this.w - 1 - i, this.h - 1 - j, 0);
			}
		});
	}
}
