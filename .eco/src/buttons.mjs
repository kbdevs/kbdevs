// Pixel buttons for the links under the intro.
import { Canvas } from './pixels.mjs';
import { LEAFY, SPROUT, drawText, textWidth } from './sprites.mjs';

const H = 18;
const ICONS = {
	huggingface: [
		'..yyyyyyy..',
		'.yyyyyyyyy.',
		'yyyyyyyyyyy',
		'yyykyyykyyy',
		'yyykyyykyyy',
		'yyyyyyyyyyy',
		'yyykkkkkyyy',
		'.yyykrkyyy.',
		'oo.yyyyy.oo',
		'yyo.....oyy',
		'.yy.....yy.',
	],
	instagram: [
		'.#######.',
		'#......##',
		'#..###..#',
		'#.#...#.#',
		'#.#...#.#',
		'#.#...#.#',
		'#..###..#',
		'#.......#',
		'.#######.',
	],
	linkedin: [
		'##.......',
		'##.......',
		'.........',
		'##.#####.',
		'##.##..##',
		'##.##..##',
		'##.##..##',
		'##.##..##',
		'##.##..##',
	],
	website: [
		'..#####..',
		'.#.#.#.#.',
		'#..#.#..#',
		'#.#...#.#',
		'#########',
		'#.#...#.#',
		'#..#.#..#',
		'.#.#.#.#.',
		'..#####..',
	],
	x: [
		'##.....##',
		'###...##.',
		'.##..##..',
		'..####...',
		'...##....',
		'..####...',
		'.##..##..',
		'##...###.',
		'#.....###',
	],
};

function key(w, face, light, dark) {
	const canvas = new Canvas(w, H);
	canvas.rect(0, 0, w, H, dark);
	canvas.rect(0, 0, w, H - 2, face);
	canvas.rect(1, 0, w - 2, 1, light);
	for (const [y, n] of [
		[0, 2],
		[1, 1],
		[H - 2, 1],
		[H - 1, 2],
	])
		for (let i = 0; i < n; i++) {
			canvas.set(i, y, 0);
			canvas.set(w - 1 - i, y, 0);
		}
	return canvas;
}

export function social(kind) {
	const canvas = key(19, 13, 14, 11);
	const icon = ICONS[kind];
	canvas.sprite(icon, (19 - icon[0].length) >> 1, (H - 1 - icon.length) >> 1, {
		'#': 9,
		k: 26,
		o: 22,
		r: 21,
		y: 23,
	});
	return canvas;
}

export const JOIN_FPS = 12.5;
// A sapling that keeps growing back.
export function join(text) {
	const w = 8 + 9 + 5 + textWidth(text) + 5 + 5 + 8;
	const [h, b, s, d] = [18, 17, 16, 14];
	return {
		H,
		W: w,
		count: 60,
		draw(i) {
			const canvas = key(w, 15, 16, 13);
			const rows =
				i < 44 || i >= 58
					? LEAFY[3]
					: i < 48
						? SPROUT[0]
						: i < 51
							? SPROUT[1]
							: i < 54
								? LEAFY[0]
								: LEAFY[2];
			const x = 12,
				y = H - 4;
			canvas.rect(x - 2, y, 5, 1, 13);
			canvas.sprite(rows, x - (rows[0].length >> 1), y - rows.length, { b, d, h, s, t: 19 });
			drawText(canvas, text, 22, 5, 10);
			const arrow = w - 13 + (i % 30 < 15 ? 0 : 1);
			canvas.sprite(['..#..', '...#.', '#####', '...#.', '..#..'], arrow, 6, { '#': 10 });
			return canvas;
		},
	};
}
