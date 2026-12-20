import plan from './bible-plan.json';

// The whole Bible in 12 phases (tools/build_bible.py). Book text lives in
// public/bible/<slug>.json and is fetched one book at a time.
export type PlanBook = { name: string; slug: string; chapters: number };
export type Phase = { title: string; why: string; books: PlanBook[] };
export const PHASES = plan.phases as Phase[];

/** Every chapter of the plan in reading order. `i` is its place in the plan. */
export type PlanChapter = { i: number; book: string; slug: string; ch: number; phase: number };
export const CHAPTERS: PlanChapter[] = PHASES.flatMap((p, phase) =>
  p.books.flatMap((b) => Array.from({ length: b.chapters }, (_, k) => ({ book: b.name, slug: b.slug, ch: k + 1, phase })))
).map((c, i) => ({ ...c, i }));
export const TOTAL_CHAPTERS = CHAPTERS.length;
/** Index of the first chapter of each phase. */
export const PHASE_START = PHASES.map((_, p) => CHAPTERS.findIndex((c) => c.phase === p));

export const chapterRef = (c: PlanChapter) => `${c.book} ${c.ch}`;
/** "Genesis 1–3", or "John 21 – Mark 2" across books. */
export function rangeRef(list: PlanChapter[]) {
  if (!list.length) return '';
  const a = list[0], b = list[list.length - 1];
  if (a === b) return chapterRef(a);
  return a.book === b.book ? `${a.book} ${a.ch}–${b.ch}` : `${chapterRef(a)} – ${chapterRef(b)}`;
}
