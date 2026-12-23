// The README around the pictures: this person's own words from profile.json, then the team.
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

// No counts in here: they are in the pictures, and a README that only changes with its words is only
// committed then.
export function readme({ base, profile, socials, team }) {
	const file = (name) => `${base}/${name}`;
	const link = (href, inner) => `<a href="${attr(href)}">${inner}</a>`;
	// People who ask for less motion get the still. Phones get a cut drawn for their width.
	const moving = (name, alt, size, small = true) =>
		`<picture><source media="(prefers-reduced-motion: reduce)" srcset="${file(`${name}.png`)}">` +
		(small ? `<source media="(max-width: 543px)" srcset="${file(`${name}-small.webp`)}">` : '') +
		`<img alt="${attr(alt)}" src="${file(`${name}.webp`)}" ${size}></picture>`;

	const lines = [
		'<!-- Drawn by .eco from profile.json. Edit profile.json, not this file. -->',
		'',
		link(
			'https://ecogpt.com',
			moving(
				'hero',
				`${profile.name}. A year of contributions, growing as a forest on a small planet.`,
				'width="100%"',
			),
		),
		'',
	];
	for (const paragraph of profile.intro ?? []) lines.push(paragraph, '');
	const buttons = socials.map(([kind, handle]) =>
		link(
			SOCIALS[kind].url(handle),
			`<img alt="${attr(`${SOCIALS[kind].label}: ${SOCIALS[kind].text(handle)}`)}" src="${file(`${kind}.png`)}" height="36">`,
		),
	);
	buttons.push(
		link('https://ecogpt.com/careers', moving('join', 'Join the Eco team', 'height="36"', false)),
	);
	lines.push(`<p>${buttons.join('&nbsp;')}</p>`, '');
	for (const [title, items] of Object.entries(profile.sections ?? {})) {
		if (items.length === 0) continue;
		lines.push(`**${title}**`, '', ...items.map((item) => `- ${item}`), '');
	}
	if (team.length === 0) return lines.join('\n');
	// One line with no spaces, so the slices meet as a single picture.
	lines.push(
		`<p>${team
			.map((m, i) =>
				link(
					`https://github.com/${m.login}`,
					moving(`team-${i + 1}`, `${m.name} on GitHub`, `width="${100 / team.length}%"`),
				),
			)
			.join('')}</p>`,
		'',
	);
	return lines.join('\n');
}
