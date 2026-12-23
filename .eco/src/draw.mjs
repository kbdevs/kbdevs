// The pictures on a profile, written to a folder.
import { readFile, writeFile } from 'node:fs/promises';
import { join as path } from 'node:path';
import { JOIN_FPS, join, social } from './buttons.mjs';
import { calendar, streak } from './calendar.mjs';
import { ZOOM, animate, png } from './encode.mjs';
import { HERO_FPS, createHero } from './hero.mjs';
import { STRIP_FPS, createStrip } from './team.mjs';

const PHONE = 232;
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

// Everyone in the team picture, and `login` even when they are not in it.
export async function loadTeam(login) {
	const roster = JSON.parse(await readFile(new URL('../team.json', import.meta.url), 'utf8'));
	return Promise.all(
		roster.filter((m) => !m.headerOnly || same(m.login, login)).map(async (m) => {
			const cal = await calendar(m.login);
			return { ...m, cal, streak: await streak(m.login, cal.days), total: cal.total };
		}),
	);
}

export async function drawHero(dir, member, name = 'hero') {
	const wide = createHero(member),
		phone = createHero(member, { W: PHONE, weeks: 30 });
	await writeFile(path(dir, `${name}.png`), png(wide.draw(0)));
	await animate(wide, HERO_FPS, [{ path: path(dir, `${name}.webp`) }]);
	await animate(phone, HERO_FPS, [{ path: path(dir, `${name}-small.webp`) }]);
}

export async function drawStrip(dir, team) {
	for (const [W, suffix] of [
		[undefined, ''],
		[PHONE, '-small'],
	]) {
		const strip = createStrip(team, { W });
		const cuts = team.map((_, i) => ({
			from: Math.round((i * strip.W * ZOOM) / team.length),
			path: path(dir, `team-${i + 1}${suffix}.webp`),
			to: Math.round(((i + 1) * strip.W * ZOOM) / team.length),
		}));
		await animate(strip, STRIP_FPS, cuts);
		if (suffix !== '') continue;
		const poster = strip.draw(0);
		for (const cut of cuts) await writeFile(cut.path.replace(/webp$/, 'png'), png(poster, cut));
	}
}

export async function drawButtons(dir, kinds) {
	const button = join('Join the Eco team');
	await writeFile(path(dir, 'join.png'), png(button.draw(0)));
	await animate(button, JOIN_FPS, [{ path: path(dir, 'join.webp') }]);
	for (const kind of kinds) await writeFile(path(dir, `${kind}.png`), png(social(kind)));
}
