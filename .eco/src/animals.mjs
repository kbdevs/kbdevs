// The team's animals. Bodies are drawn as text; legs swing from the hip, so a walk is one number.
// All of them face right. A leg is [hip column, hip row, when in the walk it steps].

const BODY = {
	fox: {
		colours: { d: 20, k: 1, o: 22, r: 21, w: 25, y: 23 },
		far: [20, 20],
		foot: 19,
		legs: [
			[8, 9, 0.5],
			[11, 9, 0],
			[19, 9, 0.75],
			[21, 9, 0.25],
		],
		long: 4,
		near: [21, 21],
		rows: [
			'..................o...o....',
			'..................oy..oy...',
			'..................ooyyoo...',
			'.................ooooookoo.',
			'ww.......yyyyyyyyooooooowwk',
			'wwoo...yyoooooooooooowwww..',
			'.woooooooooooooooooowww....',
			'..rooooooooooooooooww......',
			'....rrrrorooooooooow.......',
			'.......rrr.rrrrrrrr........',
		],
		stride: 4,
		thick: 1,
	},
	bear: {
		colours: { b: 28, h: 29, k: 1, s: 27, t: 30 },
		far: [27, 27],
		foot: 26,
		legs: [
			[3, 11, 0.5],
			[6, 11, 0],
			[15, 11, 0.75],
			[18, 11, 0.25],
		],
		long: 5,
		near: [28, 27],
		rows: [
			'....................hh..hh....',
			'............hhhhh...hbbhbbh...',
			'.........hhhbbbbbhhhbbbbbbbh..',
			'....hhhhhbbbbbbbbbbbbbbbkbbb..',
			'..hhbbbbbbbbbbbbbbbbbbbbbbttt.',
			'.hbbbbbbbbbbbbbbbbbbbbbbbttttk',
			'.hbbbbbbbbbbbbbbbbbbbbbbsttttk',
			'.bbbbbbbbbbbbbbbbbbbbbbsssttt.',
			'.bbbbbbbbbbbbbbbbbbbbbss......',
			'.sbbbbbbbbbbbbbbbbbbbbs.......',
			'.ssbbbbbbbbbbbbbbbbbbs........',
			'..ssbbbbssssssbbbbbbss........',
			'...sssss......sssssss.........',
		],
		stride: 4,
		thick: 4,
	},
	deer: {
		colours: { k: 1, o: 20, w: 25, y: 21, Y: 22 },
		far: [19, 19],
		foot: 19,
		legs: [
			[3, 14, 0.5],
			[6, 14, 0],
			[14, 14, 0.75],
			[16, 14, 0.25],
		],
		long: 8,
		near: [20, 20],
		rows: [
			'..............w..w..w..',
			'..............w.w..w...',
			'...............ww.ww...',
			'................w.w....',
			'..............YYYYY....',
			'................YYkYY..',
			'................YYYYYYk',
			'...............YYYyy...',
			'..............YYYy.....',
			'w..YYYYYYYYYYYYYYy.....',
			'wYYYYyYyYYYYYYYYyy.....',
			'.YYyyyyyyyyyYYYyyy.....',
			'.yyyyywwwyyyyyyyy......',
			'.yyyoowwwwwoyyyyo......',
			'..yyo........oyoo......',
		],
		stride: 4.5,
		thick: 1,
	},
};

// A rabbit hops instead: crouch, push, fly, land.
const HOP = [
	[
		'.....c.c...',
		'.....w.w...',
		'.....w.w...',
		'.....www...',
		'..bbbwwkw..',
		'.bwwwwwww..',
		'bwwwwwwb...',
		'wwwwwbwb...',
		'.bbbb.bb...',
	],
	[
		'......c.c...',
		'.....w.w....',
		'.....w.w....',
		'....bwwww...',
		'..bwwwwwkw..',
		'.bwwwwwwww..',
		'wwwwwwwwb...',
		'.bbww.bwb...',
		'..bbb...bb..',
	],
	[
		'....cc.......',
		'.....ww.cc...',
		'......wwww...',
		'..bwwwwwwkw..',
		'.bwwwwwwwww..',
		'wwwwwwwwwbb..',
		'.bbwb...bwb..',
		'bbb.......bb.',
	],
];

export const REACH = { bear: 30, deer: 23, fox: 27, rabbit: 12 };
// Ground covered in one full walk: a planted foot stays put for exactly two strides out of four.
export const CYCLE = { bear: 16, deer: 18, fox: 16, rabbit: 22 };

const OUTLINE = 2;
const SHADE = 13;

// x is the middle of the animal and phase counts walks. `floor(x)` is the row its feet rest on, so
// it stands on a curve instead of hovering over it.
export function drawAnimal(canvas, kind, x, floor, phase) {
	const beat = ((phase % 1) + 1) % 1;
	const left = Math.round(x - REACH[kind] / 2),
		middle = floor(x);
	// The body follows the slope a column at a time.
	const sprite = (rows, at, top, colours) => {
		rows.forEach((row, j) => {
			for (let i = 0; i < row.length; i++) {
				const c = colours[row[i]];
				if (c !== undefined) canvas.set(at + i, top + j + floor(at + i) - middle, c);
			}
		});
	};
	const flat = (colours) => Object.fromEntries(Object.keys(colours).map((c) => [c, OUTLINE]));

	if (kind === 'rabbit') {
		const air = beat < 0.35 ? 0 : Math.sin(((beat - 0.35) / 0.65) * Math.PI);
		const rows = HOP[beat < 0.22 ? 0 : beat < 0.42 ? 1 : beat < 0.86 ? 2 : 1];
		const top = Math.round(middle + 1 - rows.length - air * 6),
			colours = { b: 8, c: 9, k: 1, w: 10 };
		for (let i = 2; i < 10; i++) canvas.set(left + i, floor(left + i) + 1, SHADE);
		for (const [dx, dy] of [
			[-1, 0],
			[1, 0],
			[0, -1],
		])
			sprite(rows, left + dx, top + dy, flat(colours));
		sprite(rows, left, top, colours);
		return;
	}

	const a = BODY[kind];
	const bob = Math.sin(beat * Math.PI * 4) > 0.3 ? 1 : 0;
	const top = middle - a.long - a.legs[0][1] + bob;
	const leg = ([hip, row, when], [front, back]) => {
		const p = (beat + when) % 1;
		// Half the walk the foot is down and the body passes over it; then it lifts and swings on.
		const swing = (p - 0.5) * 2;
		const reach =
			p < 0.5 ? a.stride * (1 - 4 * p) : a.stride * (2 * swing * swing * (3 - 2 * swing) - 1);
		const lift = p < 0.5 ? 0 : Math.round(Math.sin(Math.PI * swing) * 2);
		const foot = Math.round(left + hip + reach),
			down = floor(foot) - lift,
			from = top + row + floor(left + hip) - middle;
		for (let y = from; y <= down; y++) {
			const px = Math.round(left + hip + (reach * (y - from)) / Math.max(1, down - from));
			canvas.rect(px, y, a.thick, 1, y === down ? a.foot : front);
			if (a.thick > 1 && y < down) canvas.set(px + a.thick - 1, y, back);
		}
		canvas.set(foot + a.thick, down, a.foot);
	};
	for (let i = 2; i < REACH[kind] - 6; i++) canvas.set(left + i, floor(left + i) + 1, SHADE);
	a.legs.forEach((l, i) => i % 2 === 0 && leg(l, a.far));
	sprite(a.rows, left, top - 1, flat(a.colours));
	sprite(a.rows, left, top, a.colours);
	a.legs.forEach((l, i) => i % 2 === 1 && leg(l, a.near));
}
