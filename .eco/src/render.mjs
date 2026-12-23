// Draws one teammate's profile from the profile.json in this folder: pictures in dist/, and the
// README.md around them. LOGIN=<github login> node src/render.mjs
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { drawButtons, drawHero, drawStrip, loadTeam } from './draw.mjs';
import { SOCIALS, readme } from './readme.mjs';

const login = process.env.LOGIN;
if (!login) throw new Error('LOGIN is required');
const base = `https://raw.githubusercontent.com/${login}/${login}/output`;

const profile = JSON.parse(await readFile('profile.json', 'utf8'));
const team = await loadTeam();
const me = team.find((m) => m.login.toLowerCase() === login.toLowerCase());
if (me === undefined) throw new Error(`${login} is not in team.json`);
me.name = profile.name || me.name;
const socials = Object.keys(SOCIALS)
	.map((kind) => [kind, profile.socials?.[kind]])
	.filter(([, handle]) => handle);

await rm('dist', { force: true, recursive: true });
await mkdir('dist');
await drawHero('dist', me);
await drawStrip('dist', team);
await drawButtons(
	'dist',
	socials.map(([kind]) => kind),
);
await writeFile('README.md', readme({ base, profile, socials, team }));
console.info(
	`Drew ${me.login}: ${me.total.toLocaleString('en-US')} contributions, ${me.streak}-day streak, ${team.length} teammates.`,
);
