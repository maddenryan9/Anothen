import data from './seasons.json';

// Set-apart Seasons: ten times in the year when everyone starts together.
// Text is built by tools/build_seasons.py (BSB). Dates are worked out here so
// they roll forward every year (Easter, Pentecost and Thanksgiving move).

export type SeasonId = 'fire' | 'beloved' | 'cross' | 'promise' | 'sabbath' | 'rooted' | 'golight' | 'armor' | 'overflow' | 'advent';
export type Verse = { ref: string; text: string };
export type SeasonDay = { n: number; title: string; reading: Verse; word: string; prayer: string; step: string };
export type Season = {
  id: SeasonId; title: string; length: number; promise: string; about: string; verse: Verse; days: SeasonDay[];
  color: string; rgb: string; when: string;
};
type File = {
  seasons: Omit<Season, 'color' | 'rgb' | 'when'>[];
  fasts: { name: string; how: string; verse: Verse }[];
  fastNote: string;
};
const D = data as unknown as File;

const LOOK: Record<SeasonId, { color: string; rgb: string; when: string }> = {
  fire: { color: '#ff7a3d', rgb: '255,122,61', when: 'January' },
  beloved: { color: '#ff8fb8', rgb: '255,143,184', when: 'February' },
  cross: { color: '#ff5a6e', rgb: '255,90,110', when: 'Before Easter' },
  promise: { color: '#ffc94d', rgb: '255,201,77', when: 'Before Pentecost' },
  sabbath: { color: '#7df9ff', rgb: '125,249,255', when: 'July' },
  rooted: { color: '#7dffa8', rgb: '125,255,168', when: 'August' },
  golight: { color: '#c6ff3a', rgb: '198,255,58', when: 'September' },
  armor: { color: '#b18cff', rgb: '177,140,255', when: 'October' },
  overflow: { color: '#ffa94d', rgb: '255,169,77', when: 'November' },
  advent: { color: '#9fd0ff', rgb: '159,208,255', when: 'December' },
};

export const SEASONS: Season[] = D.seasons.map((s) => ({ ...s, ...LOOK[s.id] }));
export const FASTS = D.fasts;
export const FAST_NOTE = D.fastNote;
export const seasonById = (id: string) => SEASONS.find((s) => s.id === id);

// ---------- dates ----------
const DAY = 86400000;
const at = (y: number, m: number, d: number) => new Date(y, m, d); // local midnight
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** First given weekday (0 = Sunday) on or after a date. */
const firstOn = (d: Date, weekday: number) => addDays(d, (weekday - d.getDay() + 7) % 7);

/** Western Easter Sunday (anonymous Gregorian algorithm). */
export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return at(y, month - 1, day);
}

/** The first day of a season in a given year. */
export function startOf(id: SeasonId, y: number): Date {
  switch (id) {
    case 'fire': return firstOn(at(y, 0, 1), 0); // first Sunday of the year
    case 'beloved': return at(y, 1, 1); // Feb 1, ends on Valentine's Day
    case 'cross': return addDays(easter(y), -39); // 40 days, ends on Resurrection Sunday
    case 'promise': return addDays(easter(y), 40); // 10 days after the Ascension, ends on Pentecost Sunday
    case 'sabbath': return firstOn(at(y, 6, 1), 0);
    case 'rooted': return firstOn(at(y, 7, 1), 0);
    case 'golight': return at(y, 8, 1);
    case 'armor': return at(y, 9, 1);
    case 'overflow': return addDays(firstOn(at(y, 10, 1), 4), 21 - 20); // ends on Thanksgiving (1st Thursday + 21)
    case 'advent': return at(y, 11, 1); // Dec 1 to Christmas Eve
  }
}

export type Run = {
  season: Season; year: number; key: string; start: Date; end: Date;
  /** 'soon' before the start, 'live' during, 'done' after. */
  status: 'soon' | 'live' | 'done';
  /** Today's day number while live (1-based). */
  today: number;
  /** Calendar days until the start (0 once started). */
  daysAway: number;
};
const dayDiff = (a: Date, b: Date) => Math.round((at(b.getFullYear(), b.getMonth(), b.getDate()).getTime() - at(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / DAY);

export function runOf(season: Season, year: number, now = new Date()): Run {
  const start = startOf(season.id, year);
  const end = addDays(start, season.length - 1);
  const d = dayDiff(start, now);
  const status = d < 0 ? 'soon' : d >= season.length ? 'done' : 'live';
  return { season, year, key: `${season.id}-${year}`, start, end, status, today: status === 'live' ? d + 1 : status === 'done' ? season.length : 0, daysAway: Math.max(0, -d) };
}

/** Each season's current or next run, in date order. A season whose daily
 *  content isn't written yet skips straight to its next year. */
export function year(now = new Date()): Run[] {
  return SEASONS.map((s) => {
    const r = runOf(s, now.getFullYear(), now);
    const skip = r.status === 'done' || (r.status === 'live' && !s.days.length);
    return skip ? runOf(s, now.getFullYear() + 1, now) : r;
  }).sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** The season to show first: the one running now, else the next to start. */
export function featured(now = new Date()): Run {
  const all = year(now);
  return all.find((r) => r.status === 'live') ?? all[0];
}

export function runFor(id: string, now = new Date()): Run | null {
  return year(now).find((r) => r.season.id === id) ?? null;
}

/** The calendar date of day n of a run. */
export const dateOfDay = (r: Run, n: number) => addDays(r.start, n - 1);
export const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export const longDate = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
