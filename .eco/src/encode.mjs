// Turns painted frames into files: lossless animated WebP through img2webp, and PNG stills. One
// logical pixel becomes a 4 by 4 block, which is one to one on a Retina screen at README width.
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { crc32, deflateSync } from 'node:zlib';
import { PALETTE } from './pixels.mjs';

const run = promisify(execFile);
export const ZOOM = 4;

function chunk(type, data) {
	const out = Buffer.alloc(12 + data.length);
	out.writeUInt32BE(data.length, 0);
	out.write(type, 4, 'latin1');
	data.copy(out, 8);
	out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
	return out;
}

// An indexed PNG of the canvas, or of the screen-pixel columns `from` to `to`.
export function png(canvas, { from = 0, to = canvas.w * ZOOM, level = 9 } = {}) {
	const wide = to - from,
		row = wide + 1;
	const data = Buffer.alloc(row * canvas.h * ZOOM);
	const line = Buffer.alloc(canvas.w * ZOOM);
	for (let y = 0; y < canvas.h; y++) {
		for (let x = 0; x < canvas.w; x++)
			line.fill(canvas.px[y * canvas.w + x], x * ZOOM, (x + 1) * ZOOM);
		const at = y * ZOOM * row;
		line.copy(data, at + 1, from, to);
		// The next rows are the same as this one: filter 2 says "no change from above".
		for (let z = 1; z < ZOOM; z++) data[at + z * row] = 2;
	}
	const head = Buffer.alloc(13);
	head.writeUInt32BE(wide, 0);
	head.writeUInt32BE(canvas.h * ZOOM, 4);
	head.set([8, 3], 8);
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', head),
		chunk('PLTE', Buffer.from(PALETTE.flat())),
		chunk('tRNS', Buffer.from([0])),
		chunk('IDAT', deflateSync(data, { level })),
		chunk('IEND', Buffer.alloc(0)),
	]);
}

// Paints a scene once and writes every cut of it, so slices of one picture stay in step.
export async function animate({ count, draw }, fps, cuts) {
	const dir = await mkdtemp(join(tmpdir(), 'eco-'));
	try {
		const names = cuts.map(() => []);
		for (let i = 0; i < count; i++) {
			const canvas = draw(i);
			for (const [c, { from, to }] of cuts.entries()) {
				const file = join(dir, `${c}-${String(i).padStart(4, '0')}.png`);
				names[c].push(file);
				await writeFile(file, png(canvas, { from, level: 1, to }));
			}
		}
		await Promise.all(
			cuts.map(({ path }, c) =>
				run('img2webp', [
					'-loop',
					'0',
					'-min_size',
					'-lossless',
					'-q',
					'75',
					'-m',
					'4',
					'-d',
					String(1000 / fps),
					...names[c],
					'-o',
					path,
				]),
			),
		);
	} finally {
		await rm(dir, { force: true, recursive: true });
	}
}
