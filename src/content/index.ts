import data from './lessons.json';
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

// The 7 daily steps of every lesson.
export const STEPS = [
  { key: 'watch', label: 'Watch' },
  { key: 'read', label: 'Read and memorize' },
  { key: 'quiz', label: 'Quiz' },
  { key: 'journal', label: 'Journal' },
  { key: 'pray', label: 'Pray' },
  { key: 'challenge', label: 'Challenge' },
  { key: 'talk', label: 'Talk about it' },
] as const;
export type StepKey = (typeof STEPS)[number]['key'];
export const QUIZ_DAY = 4; // questions 1-4 on the day, 5-7 in the end-of-lesson review

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
