import data from './lessons.json';
import passages from './passages.json';
import type { StageId } from '@/lib/theme';

export type QuizItem = { q: string; a: string };
export type ChallengeOption = { level: 'Easy' | 'Medium' | 'Hard'; text: string };
export type Lesson = {
  id: string;
  num: number;
  title: string;
  stage: StageId;
  milestone: boolean;
  finale: boolean;
  bigIdea: string;
  hook: string;
  teachFrom: string[];
  memory: { ref: string; text: string };
  keyPoints: string[];
  quiz: QuizItem[];
  journal: string;
  prayer: string;
  challenge: { required: string | null; alt: string | null; options: ChallengeOption[] };
  talk: string;
  deeper: string;
  badge: { name: string; ref: string } | null;
};
export type Stage = {
  id: StageId;
  land: string;
  name: string;
  when: string;
  goal: string;
  verse: string;
  lessons: string[];
};

export const STAGES = data.stages as Stage[];
export const LESSONS = data.lessons as Lesson[];
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<StageId, Stage>;
export const stageIndex = (id: StageId) => STAGES.findIndex((s) => s.id === id);

// The 6 steps of every lesson.
export const STEPS = [
  { key: 'watch', label: 'Watch and read' },
  { key: 'memorize', label: 'Memory verse' },
  { key: 'quiz', label: 'Quiz' },
  { key: 'journal', label: 'Journal' },
  { key: 'pray', label: 'Pray' },
  { key: 'challenge', label: 'Challenge' },
] as const;
export type StepKey = (typeof STEPS)[number]['key'];

// Scripture written out in full (tools/build_passages.py). Swap the translation by
// rebuilding passages.json from another verse file.
export type Verse = { c: number; v: number; t: string };
export type Passage = { ref: string; verses: Verse[] };
type PassageFile = { translation: { code: string; name: string; notice: string }; lessons: Record<string, { memory: Passage; teach: Passage[] }> };
const P = passages as PassageFile;
export const TRANSLATION = P.translation;
export const teachingOf = (id: string): Passage[] => P.lessons[id]?.teach ?? [];
// Memory verse text, with stray quote marks from the middle of a speech removed.
export function memoryOf(l: Lesson): { ref: string; text: string } {
  const m = P.lessons[l.id]?.memory;
  if (!m) return l.memory;
  let t = m.verses.map((v) => v.t).join(' ').trim();
  const bal = (o: string, c: string) => (t.split(o).length - t.split(c).length);
  if (bal('“', '”') < 0) t = t.replace(/”/g, '');
  if (bal('‘', '’') < 0 && !/\w’\w/.test(t)) t = t.replace(/’$/, '');
  if (bal('“', '”') > 0) t = t.replace(/“/g, '');
  return { ref: m.ref, text: t };
}

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
