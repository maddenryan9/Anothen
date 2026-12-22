import { STEPS, memoryOf, teachingOf, type Lesson, type StepKey } from '@/content';
import { VIDEO_IDS, VIDEO_SECONDS } from '@/content/videos';

// How long a lesson really takes, worked out from its own content so it stays
// right when the text or video changes.
const READ_WPM = 200; // reading quietly
const ALOUD_WPM = 130; // praying, or saying the memory verse
const DEFAULT_VIDEO_SECONDS = 5 * 60; // a video whose length isn't listed yet

const words = (...parts: string[]) => parts.join(' ').split(/\s+/).filter(Boolean).length;

function stepMinutes(l: Lesson, k: StepKey): number {
  switch (k) {
    case 'watch': {
      // A lesson with no video yet only counts its reading.
      const video = VIDEO_IDS[l.id] ? (VIDEO_SECONDS[l.id] ?? DEFAULT_VIDEO_SECONDS) / 60 : 0;
      const scripture = teachingOf(l.id).flatMap((p) => p.verses.map((v) => v.t));
      return video + words(l.bigIdea, ...l.keyPoints, ...scripture) / READ_WPM;
    }
    case 'memorize': // out loud three times, then the blanks
      return (words(memoryOf(l).text) * 3) / ALOUD_WPM + 1;
    case 'quiz': // a moment to think about each question
      return l.quiz.reduce((m, q) => m + words(q.q, q.a) / READ_WPM + 1 / 3, 0);
    case 'journal': // two short written answers
      return 3;
    case 'pray':
      return words(l.prayer) / ALOUD_WPM;
    case 'challenge':
      return words(l.challenge.required ?? '', ...l.challenge.options.map((o) => o.text)) / READ_WPM + 0.5;
  }
}

// Whole minutes for the steps still to do (the full lesson when nothing is done).
export function minutesLeft(l: Lesson, done: Partial<Record<StepKey, boolean>> = {}): number {
  const left = STEPS.filter((s) => !done[s.key]);
  return left.length ? Math.max(1, Math.round(left.reduce((m, s) => m + stepMinutes(l, s.key), 0))) : 0;
}
