import { LESSONS, memoryOf, type Lesson } from '@/content';
import { PLAN_BY_ID, PLANS, type Plan } from '@/content/tools';
import { currentLesson, isDone, localDay, type AppState, type PrayerItem, type PrayerTag } from './store';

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

// ---------- reading plan ----------
export function planFor(s: AppState): Plan {
  return PLAN_BY_ID[currentLesson(s).stage] ?? PLANS[0];
}
export const daysRead = (s: AppState, planId: string) => s.tools.reading[planId] ?? [];
/** First day of the plan not read yet (or the last day when finished). */
export function nextDay(s: AppState, plan: Plan) {
  const done = new Set(daysRead(s, plan.id));
  const i = plan.days.findIndex((_, d) => !done.has(d));
  return i < 0 ? plan.days.length - 1 : i;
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
