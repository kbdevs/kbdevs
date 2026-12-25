// Draws one teammate's profile from the profile.json in this folder: pictures in dist/, and their
// places in README.md, whose words are left alone. LOGIN=<github login> node src/render.mjs
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { drawButtons, drawHero, drawStrip, loadTeam } from './draw.mjs';
import { SOCIALS, readme } from './readme.mjs';

const login = process.env.LOGIN;
if (!login) throw new Error('LOGIN is required');
const base = `https://raw.githubusercontent.com/${login}/${login}/output`;

const profile = JSON.parse(await readFile('profile.json', 'utf8'));
const team = await loadTeam(login);
const me = team.find((m) => m.login.toLowerCase() === login.toLowerCase());
if (me === undefined) throw new Error(`${login} is not in team.json`);
me.name = profile.name || me.name;
// Someone with `headerOnly` gets the header and their own words, without the team picture.
const strip = me.headerOnly ? [] : team;
const socials = Object.keys(SOCIALS)
	.map((kind) => [kind, profile.socials?.[kind]])
	.filter(([, handle]) => handle);

await rm('dist', { force: true, recursive: true });
await mkdir('dist');
await drawHero('dist', me);
if (strip.length > 0) await drawStrip('dist', strip);
await drawButtons(
	'dist',
	socials.map(([kind]) => kind),
);
const current = await readFile('README.md', 'utf8').catch((error) => {
	if (error.code === 'ENOENT') return '';
	throw error;
});
await writeFile('README.md', readme({ base, current, profile, socials, team: strip }));
console.info(
	`Drew ${me.login}: ${me.total.toLocaleString('en-US')} contributions, ${me.streak}-day streak, ${strip.length} in the team picture.`,
);
