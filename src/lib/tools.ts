import { LESSONS, memoryOf, type Lesson } from '@/content';
import { CHAPTERS, TOTAL_CHAPTERS, type PlanChapter } from '@/content/bible';
import { year, type Run } from '@/content/seasons';
import { currentLesson, isDone, localDay, type AppState, type PrayerItem, type PrayerTag, type ToolsState } from './store';

// ---------- verse memory ----------
export type DeckCard = { ref: string; text: string; lesson: Lesson; current: boolean; level: number };
/** Memory verses of every finished lesson, plus this week's verse. */
export function verseDeck(s: AppState): DeckCard[] {
  const cur = currentLesson(s);
  return LESSONS.filter((l) => isDone(s, l.id) || l.id === cur.id).map((l) => {
    const m = memoryOf(l);
    return { ...m, lesson: l, current: l.id === cur.id && !isDone(s, l.id), level: s.tools.verses[m.ref]?.level ?? 0 };
  });
}
export const MASTERED = 3;
/** "Therefore if anyone…" -> "T i a i i C, h i a n c." */
export function firstLetters(t: string) {
  return t.replace(/([A-Za-z’'])[A-Za-z’'-]*/g, '$1');
}

// ---------- reading plan (whole Bible) ----------
export const readSet = (s: AppState) => new Set(s.tools.reading.bible ?? []);
export const readToday = (s: AppState) => s.tools.readLog[localDay()] ?? 0;
/** First chapter not read yet, in plan order (or the last one when finished). */
export function nextChapter(s: AppState): PlanChapter {
  const r = readSet(s);
  return CHAPTERS.find((c) => !r.has(c.i)) ?? CHAPTERS[CHAPTERS.length - 1];
}
/** The chapters still to read today to meet the pace. */
export function todaysChapters(s: AppState): PlanChapter[] {
  const left = Math.max(0, s.tools.pace - readToday(s));
  const r = readSet(s);
  return CHAPTERS.filter((c) => !r.has(c.i)).slice(0, left);
}
/** Mark chapters read and count them toward today. */
export function markRead(t: ToolsState, idx: number[]) {
  const cur = new Set(t.reading.bible ?? []);
  const fresh = idx.filter((i) => !cur.has(i));
  if (!fresh.length) return;
  fresh.forEach((i) => cur.add(i));
  t.reading.bible = [...cur].sort((a, b) => a - b);
  const d = localDay();
  t.readLog = { ...Object.fromEntries(Object.entries(t.readLog).slice(-60)), [d]: (t.readLog[d] ?? 0) + fresh.length };
}
export function paceLabel(pace: number) {
  const days = Math.ceil(TOTAL_CHAPTERS / pace);
  const months = Math.round(days / 30.4);
  if (months < 24) return `about ${months} months`;
  const q = Math.round((days / 365) * 4) / 4;
  const frac = ({ 0.25: '¼', 0.5: '½', 0.75: '¾' } as Record<number, string>)[q % 1] ?? '';
  return `about ${Math.floor(q)}${frac} years`;
}

// ---------- seasons ----------
/** Seasons to show on Today: the joined ones running now, else the next joined one to start. */
export function joinedSeasons(s: AppState): Run[] {
  const joined = year().filter((r) => s.tools.seasons[r.key]?.joined);
  const live = joined.filter((r) => r.status === 'live');
  return live.length ? live : joined.slice(0, 1);
}

// ---------- prayer list ----------
export const activePrayers = (s: AppState) => s.tools.prayers.filter((p) => !p.answeredAt);
export const answeredPrayers = (s: AppState) =>
  s.tools.prayers.filter((p) => p.answeredAt).sort((a, b) => (b.answeredAt ?? '').localeCompare(a.answeredAt ?? ''));
/** One or two names for today: whoever has waited longest, rotating day by day. */
export function prayForToday(s: AppState, n = 2): PrayerItem[] {
  const today = localDay();
  const list = activePrayers(s);
  const waiting = list.filter((p) => !p.lastPrayed || p.lastPrayed.slice(0, 10) !== today);
  return [...waiting].sort((a, b) => (a.lastPrayed ?? '').localeCompare(b.lastPrayed ?? '')).slice(0, n);
}
export const prayedToday = (p: PrayerItem) => !!p.lastPrayed && localDay(new Date(p.lastPrayed)) === localDay();

export function ago(iso?: string) {
  if (!iso) return 'not yet';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
}
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const TAGS: { id: PrayerTag; label: string; color: string }[] = [
  { id: 'lost', label: 'Needs Jesus', color: '#ffd27a' },
  { id: 'family', label: 'Family', color: '#7dffa8' },
  { id: 'friend', label: 'Friend', color: '#7df9ff' },
  { id: 'me', label: 'Me', color: '#c6ff3a' },
  { id: 'other', label: 'Other', color: '#b9a6ff' },
];
