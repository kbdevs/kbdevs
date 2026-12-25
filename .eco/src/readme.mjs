// The README: the kit's pictures and links, and this person's own words. The words in profile.json
// only start the page. After that they are edited in README.md, and a redraw never touches them.
export const SOCIALS = {
	x: { label: 'X', text: (h) => `@${h}`, url: (h) => `https://x.com/${h}` },
	instagram: { label: 'Instagram', text: (h) => `@${h}`, url: (h) => `https://instagram.com/${h}` },
	linkedin: { label: 'LinkedIn', text: (h) => h, url: (h) => `https://linkedin.com/in/${h}` },
	huggingface: { label: 'Hugging Face', text: (h) => h, url: (h) => `https://huggingface.co/${h}` },
	website: { label: 'Website', text: (h) => h, url: (h) => `https://${h}` },
};

const attr = (s) =>
	String(s)
		.replaceAll('&', '&amp;')
		.replaceAll('"', '&quot;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;');

const NOTE =
	'<!-- Edit the words here, and they stay. .eco redraws only the pictures and link buttons, from profile.json. -->';

// How each part the kit owns is found again in a README someone has edited.
const picture = (name) => `(?:(?!</p>).)*?/output/${name}\\.webp(?:(?!</p>).)*</p>`;
const PARTS = {
	note: /<!-- (?:Drawn by .*?|Edit the words here, .*?) -->/,
	hero: /<a href="https:\/\/ecogpt\.com"><picture>(?:(?!<\/a>).)*\/output\/hero\.webp(?:(?!<\/a>).)*<\/a>/,
	links: new RegExp(`<p>${picture('join')}`),
	strip: new RegExp(`<p>${picture('team-1')}`),
};

// `current` is the README as it stands, if there is one. No counts in here: they are in the pictures,
// so a redraw only commits a README when a link or the layout changed.
export function readme({ base, current = '', profile, socials, team }) {
	const file = (name) => `${base}/${name}`;
	const link = (href, inner) => `<a href="${attr(href)}">${inner}</a>`;
	// People who ask for less motion get the still. Phones get a cut drawn for their width.
	const moving = (name, alt, size, small = true) =>
		`<picture><source media="(prefers-reduced-motion: reduce)" srcset="${file(`${name}.png`)}">` +
		(small ? `<source media="(max-width: 543px)" srcset="${file(`${name}-small.webp`)}">` : '') +
		`<img alt="${attr(alt)}" src="${file(`${name}.webp`)}" ${size}></picture>`;

	const hero = link(
		'https://ecogpt.com',
		moving(
			'hero',
			`${profile.name}. A year of contributions, growing as a forest on a small planet.`,
			'width="100%"',
		),
	);
	const buttons = socials.map(([kind, handle]) =>
		link(
			SOCIALS[kind].url(handle),
			`<img alt="${attr(`${SOCIALS[kind].label}: ${SOCIALS[kind].text(handle)}`)}" src="${file(`${kind}.png`)}" height="36">`,
		),
	);
	buttons.push(
		link('https://ecogpt.com/careers', moving('join', 'Join the Eco team', 'height="36"', false)),
	);
	const links = `<p>${buttons.join('&nbsp;')}</p>`;
	// One line with no spaces, so the slices meet as a single picture.
	const slices = team.map((m, i) =>
		link(
			`https://github.com/${m.login}`,
			moving(`team-${i + 1}`, `${m.name} on GitHub`, `width="${100 / team.length}%"`),
		),
	);
	const strip = team.length === 0 ? '' : `<p>${slices.join('')}</p>`;
	const drawn = { note: NOTE, hero, links, strip };

	// Already on the template: swap each part where it stands. One they took out stays out.
	if (['hero', 'links', 'strip'].some((part) => PARTS[part].test(current))) {
		let page = current;
		for (const [part, pattern] of Object.entries(PARTS))
			page = page.replace(pattern, () => drawn[part]);
		return page;
	}

	// First draw: the pictures go around the README they already had, or the words in profile.json.
	const sections = Object.entries(profile.sections ?? {})
		.filter(([, items]) => items.length > 0)
		.flatMap(([title, items]) => [`**${title}**`, items.map((item) => `- ${item}`).join('\n')]);
	const words = current.trim()
		? [current.trim(), links]
		: [...(profile.intro ?? []), links, ...sections];
	return `${[NOTE, hero, ...words, strip].filter(Boolean).join('\n\n')}\n`;
}
