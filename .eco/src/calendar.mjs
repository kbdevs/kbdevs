// A person's last year from the same calendar GitHub shows on their profile, so the forest and its
// count always match the graph below the README.
const DAY = 86_400_000;
const TRIES = 6;
const attributes = (tag) =>
	Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const number = (text) => Number(text.replaceAll(',', ''));

export function parseCalendar(html) {
	const heading = html.match(/([\d,]+)\s+contributions?\s+in (?:the last year|\d{4})/);
	if (heading === null) throw new Error('GitHub contribution heading is missing');
	const tips = new Map(
		[...html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)].map((m) => [
			attributes(m[1]).for,
			m[2].trim(),
		]),
	);
	const days = [];
	for (const [, tag] of html.matchAll(/<td\b([^>]*)>/g)) {
		const { id, 'data-date': date } = attributes(tag);
		if (date === undefined) continue;
		const found = tips.get(id)?.match(/^(No|[\d,]+) contributions? on /);
		if (found == null)
			throw new Error(`GitHub contribution tooltip is missing or changed for ${date}`);
		days.push({ count: found[1] === 'No' ? 0 : number(found[1]), date });
	}
	days.sort((a, b) => a.date.localeCompare(b.date));
	const total = days.reduce((sum, day) => sum + day.count, 0);
	// The heading updates first, so through a busy day it runs a little ahead of the daily counts.
	const shown = number(heading[1]);
	if (days.length < 300 || Math.abs(shown - total) > Math.max(5, shown * 0.01))
		throw new Error('GitHub contribution total does not match its daily counts');
	for (let i = 1; i < days.length; i++)
		if (Date.parse(days[i].date) - Date.parse(days[i - 1].date) !== DAY)
			throw new Error('GitHub contribution dates are duplicated or incomplete');
	const lead = new Date(days[0].date).getUTCDay();
	return {
		cols: Math.ceil((lead + days.length) / 7),
		days: days.map((day, i) => ({ ...day, col: Math.floor((lead + i) / 7), row: (lead + i) % 7 })),
		total: shown,
	};
}

// GitHub answers this page with a 502 now and then, so ask again before giving up.
async function read(login, query, pause) {
	for (let attempt = 1; ; attempt++) {
		try {
			const response = await fetch(
				`https://github.com/users/${encodeURIComponent(login)}/contributions${query}`,
				{ signal: AbortSignal.timeout(20_000) },
			);
			if (!response.ok) throw new Error(`GitHub contributions for ${login}: ${response.status}`);
			return parseCalendar(await response.text());
		} catch (error) {
			if (attempt === TRIES) throw error;
			await new Promise((resolve) => setTimeout(resolve, pause * attempt));
		}
	}
}

export const calendar = (login, pause = 3000) => read(login, '', pause);

// Consecutive days with a contribution, ending today, or yesterday while today has none yet. The
// calendar runs on UTC and may already show tomorrow, so "today" is the team's own day.
export async function streak(login, days, now = new Date(), pause = 3000) {
	const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);
	let stretch = days.filter((day) => day.date <= today || day.count > 0);
	let i = stretch.length - 1,
		n = 0;
	if (i >= 0 && stretch[i].count === 0) i--;
	while (i >= 0) {
		for (; i >= 0 && stretch[i].count > 0; i--) n++;
		if (i >= 0) break;
		// No gap yet, so the streak began before these days. Carry on into the year before them.
		const before = new Date(Date.parse(stretch[0].date) - DAY).toISOString().slice(0, 10),
			year = before.slice(0, 4);
		const earlier = await read(login, `?from=${year}-01-01&to=${year}-12-31`, pause);
		stretch = earlier.days.filter((day) => day.date <= before);
		i = stretch.length - 1;
	}
	return n;
}
