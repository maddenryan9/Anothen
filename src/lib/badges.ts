import { LESSONS, type Lesson } from '@/content';
import { isDone, type AppState } from './store';

export type Badge = { lessonId: string; num: number; name: string; ref: string; mark: string };

// The guide sometimes holds a note in the badge name, like "Set Free (Galatians 5:1). Suggested; rename if you like."
function clean(l: Lesson): Badge | null {
  if (!l.badge) return null;
  let { name, ref } = l.badge;
  const m = name.match(/^(.*?)\s*\(([^)]+)\)/);
  if (m) { name = m[1]; ref = ref || m[2]; }
  name = name.replace(/\.\s*Suggested.*$/i, '').trim();
  // Monogram for the medal: initials of the people, skipping "The" and "and".
  const words = name.split(/\s+/).filter((w) => !/^(the|and|of)$/i.test(w));
  const mark = words.slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return { lessonId: l.id, num: l.num, name, ref, mark };
}

export const BADGES: Badge[] = LESSONS.map(clean).filter((b): b is Badge => !!b);
export const badgeFor = (lessonId: string) => BADGES.find((b) => b.lessonId === lessonId) ?? null;
export const earnedBadges = (s: AppState) => BADGES.filter((b) => isDone(s, b.lessonId));
