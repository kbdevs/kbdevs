// The team's animals. Bodies are drawn as text; legs swing from the hip, so a walk is one number.
// All of them face right, and all but the eagle walk. A leg is [hip column, hip row, when in the walk it steps].

const BODY = {
	// Black on a night sky, so moonlight picks out its back.
	panther: {
		colours: { b: 1, e: 24, h: 2, k: 21, s: 1 },
		edge: 7,
		far: [1, 1],
		foot: 1,
		legs: [
			[8, 9, 0.5],
			[11, 9, 0],
			[22, 9, 0.75],
			[25, 9, 0.25],
		],
		long: 6,
		near: [2, 1],
		rows: [
			'............................bb.bb..',
			'............................bbbbbb.',
			'...........................bbbbebbb',
			'.........hhhhhh....hhhhhhhbbbbbbbbk',
			'......hhhbbbbbbhhhhbbbbbbbbbbbbbbb.',
			'....hhbbbbbbbbbbbbbbbbbbbbbbbbbb...',
			'..bbbbbbbbbbbbbbbbbbbbbbbbbbb......',
			'.bb..bbbbbbbbbbbbbbbbbbbbbbb.......',
			'bb...bbbbbbbbbbbbbbbbbbbbbbb.......',
			'bb...bbbbbbbbsssssssbbbbbbbb.......',
			'.bb...bbbbbb.........bbbbbb........',
		],
		stride: 4.5,
		thick: 3,
	},
	lion: {
		colours: { b: 29, d: 26, h: 30, k: 1, m: 27, n: 28, s: 28, t: 30 },
		far: [28, 28],
		foot: 27,
		legs: [
			[5, 11, 0.5],
			[8, 11, 0],
			[17, 11, 0.75],
			[20, 11, 0.25],
		],
		long: 5,
		near: [29, 28],
		rows: [
			'......................mmmmm......',
			'....................mmmnnnmmm....',
			'...................mmnnnbbbbm....',
			'...................mnnnbbbkbbb...',
			'.......hhhhhhhhhh.mmnnnbbbbbttk..',
			'.....hhbbbbbbbbbbhmnnnnnbbttttt..',
			'...bbbbbbbbbbbbbbbmmnnnnnsttt....',
			'..b.bbbbbbbbbbbbbbmmnnnnnnmm.....',
			'.b..bbbbbbbbbbbbbbbmmnnnnmm......',
			'.b..sbbbbbbbbbbbbbbbmmmnmm.......',
			'.b..ssbbbbbbbbbbbbbbbmmmb........',
			'mm...ssbbbsssssssbbbbbbb.........',
			'mm....ssss.......sssss...........',
		],
		stride: 4,
		thick: 3,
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
	tiger: {
		colours: { b: 36, h: 37, k: 1, n: 21, s: 35, w: 25 },
		far: [35, 35],
		foot: 35,
		legs: [
			[6, 11, 0.5],
			[9, 11, 0],
			[19, 11, 0.75],
			[22, 11, 0.25],
		],
		long: 5,
		near: [36, 35],
		rows: [
			'.kk......................bb...bb...',
			'kb.......................bbbbbbbb..',
			'bb......................bbbkbkbbb..',
			'.kk.....hhhhhh....hhhh..bbkbbbkbbb.',
			'.bb..hhhkbbkbbhhhhkbbkhhkbbbbbbwwwn',
			'..kkhkbbkbbkbbkbbbkbbkbbkkbbbwwwwww',
			'..bbbkbbkbbkbbkbbkbbbkbbbkkwwwwww..',
			'...bbkbbkbbkbbkbbkbbkbbkbbkkwwww...',
			'...bbbkbbkbbkbbkbbbkbbbkbbbbww.....',
			'...bbbkbbkbbbbbkbbbkbbbkbbbb.......',
			'...sbbbkbbbbbbbbbbbbbbkbbbb........',
			'...ssbbbbwwwwwwwwwwwbbbbbbs........',
			'....ssss...........sssss...........',
		],
		stride: 4.2,
		thick: 3,
	},
	wolf: {
		colours: { b: 32, d: 31, h: 33, k: 1, s: 31, w: 34 },
		far: [31, 31],
		foot: 31,
		legs: [
			[7, 10, 0.5],
			[10, 10, 0],
			[18, 10, 0.75],
			[21, 10, 0.25],
		],
		long: 6,
		near: [32, 31],
		rows: [
			'......................d...d....',
			'......................bd.bd....',
			'......................bbbbb....',
			'.....................hbbbkbb...',
			'.........hhhhhhh..hhhbbbbbbwwwk',
			'.....hhhhbbbbbbbhhbbbbbbbwwwww.',
			'..hhhbbbbbbbbbbbbbbbbbbwwww....',
			'.dbbbbbbbbbbbbbbbbbbbbwwww.....',
			'dbbb..sbbbbbbbbbbbbbbbwww......',
			'dbb...sbbbbbbbbbbbbbbbww.......',
			'.w....ssbbbwwwwwwwbbbbb........',
			'.......sss.........sss.........',
		],
		stride: 4.2,
		thick: 2,
	},
};

// An eagle flies instead: one body, and a wing that is up, level or down.
const EAGLE = {
	colours: { b: 27, d: 26, h: 28, k: 1, o: 22, s: 26, v: 34, w: 10, y: 23 },
	body: [
		'......................wwww.....',
		'...............hhhhhhwwwwwwo...',
		'ww.......hhhhhbbbbbbbwwwwkwooo.',
		'wwwwwwhhhbbbbbbbbbbbbwwwwwwoooo',
		'vwwwwwsbbbbbbbbbbbbbbbwwwv....o',
		'.vvv...sssbbbbbbbbbbsss........',
		'...........ssssssss............',
		'..........yy.yy................',
	],
	// Each wing: how far above the body's first row it starts, then its rows.
	wings: {
		up: [
			10,
			[
				'....d..d.......................',
				'....dd.dd.d....................',
				'.....dd.dddd...................',
				'.....dddbddbd..................',
				'......ddbbdbbd.................',
				'.......dbbbbbbh................',
				'.......ddbbbbbbh...............',
				'........dbbbbbbbh..............',
				'........ddbbbbbbbh.............',
				'.........dbbbbbbbbh............',
				'.........ddbbbbbbbbh...........',
				'..........dbbbbbbbbh...........',
				'...........dbbbbbbb............',
				'............ddbbbb.............',
			],
		],
		level: [
			6,
			[
				'..d..d.........................',
				'..dd.ddd.......................',
				'...ddddbbhh....................',
				'....dddbbbbbhhh................',
				'......ddbbbbbbbhh..............',
				'.......dddbbbbbbbh.............',
				'..........dbbbbbbbh............',
				'............dbbbbbbb...........',
				'..............dbbbb............',
			],
		],
		down: [
			-3,
			[
				'...........hhhhhhhh............',
				'..........hbbbbbbbb............',
				'.........hbbbbbbbbd............',
				'........hbbbbbbbbd.............',
				'.......hbbbbbbbdd..............',
				'......ddbbbbbddd...............',
				'......dddbbddd.................',
				'.....dd.dd.dd..................',
				'.....d..d..d...................',
			],
		],
	},
	// How high its body flies above the ground, clear of the name and most of the trees.
	high: 20,
};
// Two beats, then a glide, in eighths of a cycle.
const BEAT = ['up', 'level', 'down', 'level', 'up', 'level', 'down', 'level', ...Array(8).fill('level')];

export const REACH = { bear: 30, eagle: 31, lion: 33, panther: 35, tiger: 35, wolf: 31 };
// Ground covered in one full walk: a planted foot stays put for exactly two strides out of four.
export const CYCLE = { bear: 16, eagle: 58, lion: 16, panther: 18, tiger: 17, wolf: 17 };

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

	if (kind === 'eagle') {
		const rise = Math.round(Math.sin(beat * Math.PI * 2)),
			top = middle - EAGLE.high + rise;
		const [above, wing] = EAGLE.wings[BEAT[Math.floor(beat * BEAT.length)]];
		const edge = Object.fromEntries(Object.keys(EAGLE.colours).map((c) => [c, OUTLINE]));
		for (const [rows, at] of [
			[EAGLE.body, top],
			[wing, top - above],
		]) {
			// Outlined all round, or its beak is lost against a sunset.
			for (const [dx, dy] of [
				[0, -1],
				[0, 1],
				[-1, 0],
				[1, 0],
			])
				sprite(rows, left + dx, at + dy, edge);
			sprite(rows, left, at, EAGLE.colours);
		}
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
	const edge = Object.fromEntries(Object.keys(a.colours).map((c) => [c, a.edge ?? OUTLINE]));
	sprite(a.rows, left, top - 1, edge);
	sprite(a.rows, left, top, a.colours);
	a.legs.forEach((l, i) => i % 2 === 1 && leg(l, a.near));
}
