import data from './moments.json';
import type { StageId } from '@/lib/theme';

// Daily 60-second moments: a verse (Berean Standard Bible), a one-line prayer and one question.
// Edit tools/moments_source.py and run `npm run build-moments` to change them.
export type Moment = { id: string; stage: StageId; ref: string; text: string; prayer: string; question: string };
export const MOMENTS = data as Moment[];

const DAY_MS = 86_400_000;

// Same moment all day, a new one each day, drawn from the person's current stage.
export function momentFor(stage: StageId, day: string): Moment {
  const pool = MOMENTS.filter((m) => m.stage === stage);
  const [y, mo, d] = day.split('-').map(Number);
  const n = Math.floor(Date.UTC(y, mo - 1, d) / DAY_MS);
  return pool[((n % pool.length) + pool.length) % pool.length];
}
export const MOMENT_BY_ID: Record<string, Moment> = Object.fromEntries(MOMENTS.map((m) => [m.id, m]));
