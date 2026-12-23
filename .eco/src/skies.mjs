// Five skies over the same planet: dawn, day, rain, dusk and night. Each paints
// everything above the horizon for a moment `u` in the loop (0 to 1, where 1 looks like 0) and
// says how its light falls on the name, the ground and the sea. A hero is on its own and leaves
// `spot` out. The team strip passes the middle and width of a person's slice, so the sun rises
// behind them, and gets a plainer sky.
import { BLUE, GREEN, clamp, rng, smooth, tone } from './pixels.mjs';

const TAU = Math.PI * 2;
const wave = (u, n = 1, phase = 0) => Math.sin(TAU * (n * u + phase));
const wrap = (v, span) => ((v % span) + span) % span;

// ---- Shared pieces ----------------------------------------------------------------------------

function starField({ W }, seed, amount, floor) {
	const random = rng(seed);
	return Array.from({ length: amount }, () => ({
		big: random() < 0.09,
		phase: random(),
		speed: 3 + Math.floor(random() * 6),
		steady: random() < 0.55,
		x: Math.floor(random() * W),
		y: Math.floor(random() ** 1.3 * floor),
	}));
}

function drawStars(canvas, stars, u, open) {
	for (const s of stars) {
		if (!open(s.x, s.y)) continue;
		const glow = s.steady ? 0.5 : 0.5 + 0.5 * wave(u, s.speed, s.phase);
		if (s.big) {
			canvas.set(s.x, s.y, glow > 0.35 ? 9 : 7);
			for (let i = 1; i <= (glow > 0.75 ? 2 : 1); i++)
				for (const [dx, dy] of [
					[i, 0],
					[-i, 0],
					[0, i],
					[0, -i],
				])
					canvas.set(s.x + dx, s.y + dy, i === 2 ? 6 : glow > 0.75 ? 9 : glow > 0.35 ? 8 : 6);
		} else canvas.set(s.x, s.y, glow > 0.8 ? 9 : glow > 0.45 ? 7 : 5);
	}
}

function shootingStar(canvas, u, when, x0, y0, reach) {
	const p = wrap(u - when, 1) / 0.028;
	if (p > 1.35) return;
	for (let i = 0; i < 20; i++) {
		const d = p * reach - i * 1.6;
		if (d < 0 || d > reach) continue;
		canvas.set(
			Math.round(x0 + d),
			Math.round(y0 + d * 0.42),
			i < 2 ? 10 : i < 6 ? 9 : i < 11 ? 8 : i < 15 ? 6 : 4,
		);
	}
}

// A sun on the horizon with rings of light breathing out of it.
function drawSun(canvas, { W, horizon }, sun, u) {
	const { x: sx, y: sy, r, core, edge } = sun;
	for (let y = Math.floor(sy - r); y <= sy + r; y++)
		for (let x = Math.floor(sx - r); x <= sx + r; x++) {
			if (x < 0 || x >= W || y > horizon(x)) continue;
			const d = Math.hypot(x - sx, y - sy);
			if (d <= r)
				canvas.set(x, y, tone([edge, core], 1.5 * (1 - d / r) + 0.25 - 0.012 * (y - sy + r), x, y));
		}
	const beat = wrap(u * 6, 1);
	for (let a = 0; a < 360; a += 5) {
		const ring = r + 3 + ((a / 5) % 2) * 2 + Math.round(beat * 2);
		const x = Math.round(sx + Math.cos((a * TAU) / 360) * ring),
			y = Math.round(sy + Math.sin((a * TAU) / 360) * ring);
		if (x >= 0 && x < W && y <= horizon(x) && (a / 5) % 2 === Math.floor(u * 12) % 2)
			canvas.set(x, y, edge);
	}
}

// Birds in a loose line, wings alternating.
const BIRD = [
	['b...b', '.b.b.', '..b..'],
	['.....', 'bb.bb', '..b..'],
	['.....', '..b..', 'bb.bb'],
	['.....', 'bb.bb', '..b..'],
];
function drawBirds(canvas, { W }, birds, u, frame, colour) {
	for (const b of birds) {
		const x = Math.round(wrap(b.x + b.dir * u * (W + 60), W + 60) - 30),
			y = Math.round(b.y + 3 * wave(u, 4, b.phase));
		canvas.sprite(BIRD[Math.floor(frame / 4 + b.phase * 8) % 4], x, y, { b: colour });
	}
}
const flock = (x, y, dir) =>
	[
		[0, 0],
		[9, -4],
		[10, 5],
		[20, -7],
		[21, 9],
	].map(([dx, dy], i) => ({ dir, phase: i * 0.17, x: x - dir * dx, y: y + dy }));

// Clouds come in evenly spaced copies and drift from one copy to the next in a loop: slow, and the
// end still meets the start.
const drift = (x, u, span, copies) =>
	Array.from({ length: copies }, (_, i) => wrap(x + ((u + i) * span) / copies, span));

// Long, flat clouds built from bars, lit from below.
function strata(seed, rows, W) {
	const random = rng(seed);
	return rows.map(([x, y, wide, tall]) => ({
		bars: Array.from({ length: tall }, (_, j) => {
			const from = j / (tall - 1 || 1),
				full = 1 - Math.abs(from - 0.62) ** 1.4 * 1.5;
			return {
				half: wide * clamp(full * (0.72 + 0.4 * random()), 0.12, 1),
				shift: (random() - 0.5) * wide * 0.5,
			};
		}),
		wide,
		x: x * W,
		y,
	}));
}
function drawStrata(canvas, { W, horizon }, list, u, ramp) {
	for (const c of list)
		for (const at of drift(c.x + c.wide * 1.5, u, W * 1.5 + c.wide * 3, 3))
			c.bars.forEach(({ half, shift }, j) => {
				const y = c.y + j,
					mid = at - c.wide * 1.5 + shift,
					from = Math.round(mid - half),
					to = Math.round(mid + half);
				for (let x = Math.max(0, from); x < Math.min(W, to); x++) {
					if (y >= horizon(x)) continue;
					const edge = Math.min(x - from, to - 1 - x) / 9;
					if (tone([0, 1], edge, x, y) === 1)
						canvas.set(x, y, tone(ramp, (j + 0.5) / c.bars.length, x + 1, y + 2));
				}
			});
}

// Fair-weather clouds: a flat base and a few round tops.
const CUMULUS = [
	[
		[0, 9],
		[13, 14],
		[30, 11],
		[43, 7],
	],
	[
		[0, 6],
		[10, 10],
		[22, 7],
	],
	[
		[0, 8],
		[12, 12],
		[27, 16],
		[45, 12],
		[58, 8],
	],
	[
		[0, 5],
		[8, 8],
		[18, 6],
	],
];
function drawCumulus(canvas, { W, horizon }, list, u, copies) {
	for (const c of list) {
		const bumps = CUMULUS[c.kind],
			wide = bumps.at(-1)[0] + 32,
			top = c.y - Math.max(...bumps.map(([, r]) => r)) * 1.15;
		for (const at of drift(c.x + wide, u, W * 1.4 + wide, copies)) {
			const left = Math.round(at - wide);
			for (let x = Math.max(0, left - 16); x < Math.min(W, left + wide); x++)
				for (let y = Math.floor(top); y <= c.y; y++) {
					if (y >= horizon(x)) break;
					let deep = 0;
					for (const [dx, r] of bumps)
						deep = Math.max(deep, 1 - Math.hypot(x - left - dx, (y - c.y + r * 0.2) / 0.95) / r);
					if (deep > 0)
						canvas.set(
							x,
							y,
							tone(c.ramp, clamp(1.05 - (y - top) / (c.y - top) + 0.18 * deep), x, y),
						);
				}
		}
	}
}

// A hot-air balloon: round on top, gathered to a basket, with stripes that wrap round it.
function drawBalloon(canvas, x0, y0, r, stripes) {
	const cx = Math.round(x0),
		cy = Math.round(y0);
	for (let y = -r; y <= r * 1.35; y++) {
		const half =
			y <= 0 ? Math.sqrt(Math.max(0, r * r - y * y)) : r * Math.cos((y / (r * 1.35)) * 1.18);
		const w = Math.round(half);
		for (let x = -w; x <= w; x++) {
			const turn = Math.asin(clamp(x / (half + 0.4), -1, 1)) / Math.PI + 0.5;
			const stripe = stripes[Math.min(4, Math.floor(turn * 5)) % 2];
			canvas.set(
				cx + x,
				cy + y,
				tone(stripe, 0.78 - (0.75 * (x + r)) / (2 * r) + (0.25 * -y) / r + 0.25, cx + x, cy + y),
			);
		}
	}
	const foot = cy + Math.round(r * 1.35);
	canvas.rect(cx - 1, foot + 1, 3, 1, 19);
	canvas.rect(cx - 1, foot + 3, 3, 2, 20);
}

// A crescent, lit from the lower left.
function drawMoon(canvas, cx, cy, r) {
	for (let y = -r - 5; y <= r + 5; y++)
		for (let x = -r - 5; x <= r + 5; x++) {
			const d = Math.hypot(x, y),
				bite = Math.hypot(x - r * 0.55, y + r * 0.4);
			if (d <= r && bite > r * 0.92)
				canvas.set(
					cx + x,
					cy + y,
					tone([7, 8, 9, 10], 1.25 * (bite / r - 0.92) + 0.35, cx + x, cy + y),
				);
		}
}

// ---- Night ------------------------------------------------------------------------------------

function night(geo, spot) {
	const { H, W, horizon } = geo,
		alone = spot === undefined;
	const stars = starField(geo, 11, 170, 118);
	const curtains = [
		{ a: 0.12, b: 0.62, c: 0.02, drift: 1, gain: 1, tall: 38, y: 62 },
		{ a: 0.6, b: 0.2, c: 0.3, drift: -1, gain: 0.6, tall: 30, y: 34 },
	];
	const AURORA = [2, 12, 13, 14, 15, 16, 17, 18],
		HIGH = [2, 3, 4, 5, 6, 7];
	// The strip's loop is half as long, so its waves make half as many turns.
	const turns = (n) => (alone ? n : Math.sign(n) * Math.max(1, Math.round(Math.abs(n) / 2)));
	const shine = new Float32Array(W),
		strength = new Float32Array(W * H),
		height = new Float32Array(W * H);
	return {
		glint: 8,
		land: GREEN,
		letters: [7, 8, 9, 10],
		light: (x) => shine[clamp(x, 0, W - 1)] * 0.22,
		rim: [9, 8],
		sea: BLUE,
		paint(canvas, u) {
			strength.fill(0);
			shine.fill(0);
			for (const k of curtains)
				for (let x = 0; x < W; x++) {
					const base =
						k.y +
						13 * wave(u, k.drift, x / 460 + k.a) +
						7 * wave(u, turns(-k.drift * 2), x / 170 + k.b) +
						2.5 * wave(u, turns(k.drift * 3), x / 63 + k.c);
					const fold = x / 29 + 0.5 * wave(u, 1, x / 150);
					const ray =
						(0.5 + 0.5 * wave(u, turns(k.drift * 4), fold + k.b)) *
						(0.7 + 0.3 * wave(u, turns(-3), x / 11));
					const patch = smooth(clamp(0.58 + 0.56 * wave(u, -k.drift, x / 520 + k.c)));
					const gain = k.gain * patch * (0.3 + 0.7 * ray);
					const tall = k.tall * (0.6 + 0.8 * ray);
					shine[x] = Math.max(shine[x], gain);
					for (let y = Math.max(0, Math.floor(base - tall * 3)); y < Math.min(H, base + 10); y++) {
						const up = base - y,
							v = gain * (up > 0 ? Math.exp(-up / tall) : Math.exp(up / 3)),
							i = y * W + x;
						if (v > strength[i]) height[i] = up / tall;
						strength[i] = 1 - (1 - strength[i]) * (1 - v);
					}
				}
			for (let x = 0; x < W; x++) {
				const h = horizon(x);
				for (let y = 0; y <= h; y++) {
					const i = y * W + x,
						s = strength[i],
						e = h - y;
					const air = 0.02 + 0.2 * Math.exp(-e / 26) + 0.34 * Math.exp(-e / 5);
					if (s < air * 0.9) canvas.set(x, y, tone(BLUE, air, x, y));
					else if (tone([0, 1], (height[i] - 0.75) * 1.3, x + 2, y + 1) === 1)
						canvas.set(x, y, tone(HIGH, s * 1.25, x, y));
					else canvas.set(x, y, tone(AURORA, s, x, y));
				}
			}
			drawStars(canvas, stars, u, (x, y) => strength[y * W + x] < 0.2 && y < horizon(x) - 6);
			if (!alone) return;
			drawMoon(canvas, W - 44, 26, 9);
			shootingStar(canvas, u, 0.13, 250, 6, 78);
			shootingStar(canvas, u, 0.61, 40, 14, 60);
		},
	};
}

// ---- Dawn -------------------------------------------------------------------------------------

function dawn(geo, spot) {
	const { W, horizon } = geo,
		alone = spot === undefined;
	const SKY = [23, 24, 25, 9, 8, 7, 6, 5, 4, 3];
	const sun = {
		core: 25,
		edge: 24,
		r: Math.min(21, (spot?.room ?? W) * 0.3),
		x: Math.round(spot?.x ?? W * 0.24),
	};
	const stars = starField(geo, 23, 40, 26);
	const high = strata(
			41,
			[
				[0.1, 12, 46, 5],
				[0.82, 27, 58, 7],
			],
			W,
		),
		low = strata(
			77,
			[
				[0.05, 62, 52, 6],
				[0.5, 84, 62, 4],
				[0.93, 72, 50, 7],
			],
			W,
		);
	const birds = flock(330, 52, -1);
	return {
		glint: 24,
		land: [11, 12, 13, 14, 15, 16, 17, 24],
		letters: [23, 24, 25, 10],
		light: (x) => 0.1 + 0.3 * Math.exp(-(((x - sun.x) / 90) ** 2)),
		rim: [25, 24],
		sea: [3, 4, 5, 6, 7, 8, 9],
		shadow: 4,
		paint(canvas, u, frame) {
			sun.y = horizon(sun.x) - 5 + 1.5 * wave(u, 1);
			for (let x = 0; x < W; x++) {
				const h = horizon(x);
				for (let y = 0; y <= h; y++) {
					const e = h - y,
						d = Math.hypot(x - sun.x, (y - sun.y) * 1.25);
					const ray =
						0.03 *
						Math.sin(Math.atan2(y - sun.y, x - sun.x) * 22 + TAU * u * 2) *
						Math.exp(-d / 90);
					canvas.set(x, y, tone(SKY, 1 - Math.exp(-e / 44) - 0.42 * Math.exp(-d / 46) + ray, x, y));
				}
			}
			drawStars(canvas, stars, u, () => true);
			if (alone) drawStrata(canvas, geo, high, u, [5, 6, 7, 8]);
			drawSun(canvas, geo, sun, u);
			if (!alone) return;
			drawStrata(canvas, geo, low, u, [22, 23, 24, 25]);
			drawBirds(canvas, geo, birds, u, frame, 3);
		},
	};
}

// ---- Day --------------------------------------------------------------------------------------

function day(geo, spot) {
	const { W, horizon } = geo,
		alone = spot === undefined;
	const SKY = [10, 9, 8, 7, 6, 6, 5],
		FAR = [7, 7, 8],
		NEAR = [7, 8, 9, 10, 10];
	const CORAL = [
			[20, 21, 21, 22],
			[22, 23, 24, 25],
		],
		SEA = [
			[4, 5, 6, 7],
			[7, 8, 9, 10],
		],
		LEAF = [
			[14, 15, 16, 17],
			[17, 18, 18, 25],
		];
	const far = [
		{ kind: 1, ramp: FAR, x: 78, y: 22 },
		{ kind: 3, ramp: FAR, x: 150, y: 58 },
	];
	const near = alone
		? [
				{ kind: 0, ramp: NEAR, x: 176, y: 95 },
				{ kind: 2, ramp: NEAR, x: 345, y: 86 },
			]
		: [{ kind: 0, ramp: NEAR, x: spot.x + spot.room * 0.2, y: 31 }];
	// On a phone the name leaves room only in the corners.
	const balloons = !alone
		? [{ phase: 0.1, r: 8, stripes: CORAL, sway: 3, x: spot.x - spot.room * 0.24, y: 17 }]
		: W < 300
			? [
					{ phase: 0.1, r: 9, stripes: CORAL, sway: 3, x: 20, y: 20 },
					{ phase: 0.55, r: 6, stripes: SEA, sway: 3, x: W - 20, y: 32 },
				]
			: [
					{ phase: 0.1, r: 14, stripes: CORAL, sway: 6, x: 44, y: 38 },
					{ phase: 0.55, r: 9, stripes: SEA, sway: 6, x: W - 39, y: 24 },
					{ phase: 0.8, r: 6, stripes: LEAF, sway: 6, x: W - 85, y: 40 },
				];
	const birds = flock(120, 14, 1);
	const float = (canvas, u) => {
		for (const b of balloons)
			drawBalloon(
				canvas,
				b.x + b.sway * wave(u, 1, b.phase),
				b.y + b.sway * 0.8 * wave(u, 2, b.phase + 0.3),
				b.r,
				b.stripes,
			);
	};
	return {
		glint: 10,
		land: [12, 13, 14, 15, 16, 17, 18],
		letters: [8, 9, 10],
		light: (x, u) => 0.13 - 0.1 * Math.max(0, wave(u, -1, x / 260)) ** 2,
		rim: [10, 9],
		sea: [4, 5, 6, 7, 8, 9],
		shadow: 4,
		paint(canvas, u, frame) {
			for (let x = 0; x < W; x++) {
				const h = horizon(x);
				for (let y = 0; y <= h; y++) canvas.set(x, y, tone(SKY, 1 - Math.exp(-(h - y) / 30), x, y));
			}
			if (alone) {
				drawCumulus(canvas, geo, far, u, 3);
				drawBirds(canvas, geo, birds, u, frame, 3);
				float(canvas, u);
				drawCumulus(canvas, geo, near, u, 2);
			} else {
				drawCumulus(canvas, geo, near, u, 5);
				float(canvas, u);
			}
		},
	};
}

// ---- Rain -------------------------------------------------------------------------------------

// A shower passing over, and the rainbow it leaves.
function rain(geo, spot) {
	const { W, horizon } = geo,
		alone = spot === undefined;
	const SKY = [25, 34, 33, 32, 32, 31, 31, 38],
		CLOUD = [38, 38, 31, 32, 33],
		BANDS = [21, 22, 24, 17, 7, 6];
	// It stands on the planet, over the name or, in the strip, over the animal.
	const wide = alone ? Math.min(180, W * 0.455) : spot.room * 0.47;
	const bow = alone
		? { a: wide, b: 102, thick: 12, x: (W - 1) / 2, y: 112 }
		: { a: wide, b: Math.min(44, wide * 1.35), thick: Math.min(8, wide / 5), x: spot.x, y: 55 };
	const clouds = alone
		? [
				{ kind: 2, ramp: CLOUD, x: 60, y: 20 },
				{ kind: 0, ramp: CLOUD, x: 210, y: 12 },
				{ kind: 2, ramp: CLOUD, x: 360, y: 24 },
			]
		: [{ kind: 1, ramp: CLOUD, x: spot.x + spot.room * 0.1, y: 14 }];
	const random = rng(47);
	const drops = Array.from({ length: Math.round(W / 3.4) }, () => ({
		falls: (alone ? 14 : 8) + Math.floor(random() * 5),
		long: 3 + Math.floor(random() * 3),
		x: random() * W,
		y: random(),
	}));
	return {
		glint: 34,
		land: [11, 12, 13, 14, 15, 16, 17],
		letters: [16, 17, 18, 10],
		light: (x) => 0.06 + 0.1 * Math.exp(-(((x - bow.x) / 120) ** 2)),
		rim: [25, 18],
		sea: [2, 3, 31, 32, 33],
		shadow: 3,
		paint(canvas, u) {
			for (let x = 0; x < W; x++) {
				const h = horizon(x);
				for (let y = 0; y <= h; y++) {
					canvas.set(x, y, tone(SKY, 1 - Math.exp(-(h - y) / 34), x, y));
					// How far inside the outer edge of the arch this pixel is.
					const dx = (x - bow.x) / bow.a,
						dy = (y - bow.y) / bow.b,
						f = Math.hypot(dx, dy) || 1,
						deep = ((1 - f) * f) / Math.hypot(dx / bow.a, dy / bow.b) / bow.thick;
					if (deep < 0 || deep >= 1) continue;
					const shine = 0.78 + 0.16 * wave(u, 2, x / 190 - y / 130);
					if (tone([0, 1], shine, x + 1, y + 3) === 1)
						canvas.set(x, y, BANDS[Math.floor(deep * BANDS.length)]);
				}
			}
			for (const d of drops) {
				const span = alone ? 150 : 72,
					y = Math.round(wrap(d.y + u * d.falls, 1) * span) - 8;
				for (let i = 0; i < d.long; i++) {
					const px = Math.round(wrap(d.x - (y + i) * 0.22, W));
					if (y + i < horizon(px)) canvas.set(px, y + i, i === d.long - 1 ? 9 : 33);
				}
			}
			drawCumulus(canvas, geo, clouds, u, alone ? 2 : 5);
		},
	};
}

// ---- Dusk -------------------------------------------------------------------------------------

function dusk(geo, spot) {
	const { W, horizon } = geo,
		alone = spot === undefined;
	const SKY = [24, 23, 22, 21, 20, 20, 19, 3, 2];
	const sun = {
		core: 25,
		edge: 24,
		r: alone ? 30 : Math.min(24, spot.room * 0.34),
		x: Math.round(spot?.x ?? W * 0.82),
	};
	const stars = starField(geo, 5, 90, 60);
	const back = strata(
			19,
			[
				[0.12, 26, 60, 6],
				[0.9, 42, 70, 8],
			],
			W,
		),
		front = strata(
			63,
			[
				[0.2, 74, 64, 7],
				[0.72, 88, 70, 5],
				[0.98, 100, 46, 5],
			],
			W,
		);
	const birds = flock(260, 40, 1);
	// Beside someone else's sky, the glow dies away before it reaches them.
	const fall = (x) =>
		alone ? 0 : 0.5 * smooth(clamp((Math.abs(x - sun.x) / spot.room - 0.3) / 0.7));
	return {
		glint: 23,
		land: [11, 12, 13, 14, 15, 23, 22],
		letters: [22, 23, 24, 25],
		light: (x) => 0.02 + 0.2 * Math.exp(-(((x - sun.x) / 80) ** 2)),
		rim: [24, 22],
		sea: [2, 3, 19, 20, 21, 22],
		shadow: 19,
		paint(canvas, u, frame) {
			sun.y = horizon(sun.x) - 12 + 1.5 * wave(u, 1);
			for (let x = 0; x < W; x++) {
				const h = horizon(x);
				for (let y = 0; y <= h; y++) {
					const e = h - y,
						d = Math.hypot(x - sun.x, (y - sun.y) * 1.2);
					canvas.set(
						x,
						y,
						tone(SKY, 1.04 - Math.exp(-e / 46) - 0.3 * Math.exp(-d / 40) + fall(x), x, y),
					);
				}
			}
			drawStars(canvas, stars, u, (x, y) => y < 52);
			if (alone) drawStrata(canvas, geo, back, u, [19, 20, 20, 21]);
			drawSun(canvas, geo, sun, u);
			if (!alone) return;
			drawStrata(canvas, geo, front, u, [20, 21, 21, 22]);
			drawBirds(canvas, geo, birds, u, frame, 19);
		},
	};
}

export const SKIES = { dawn, day, dusk, night, rain };
