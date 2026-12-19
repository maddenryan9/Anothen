export type Question = { id: string; q: string; options: { v: string; label: string; hint?: string }[] };

export const QUESTIONS: Question[] = [
  { id: 'stage', q: 'Where are you in your walk with Jesus?', options: [
    { v: 'new', label: 'I just decided to follow Jesus' },
    { v: 'young', label: 'Following Him for less than a year' },
    { v: 'grow', label: 'A while now, but I want to go deeper' },
    { v: 'back', label: 'Coming back after time away' } ] },
  { id: 'bapt', q: 'Have you been baptized in water?', options: [
    { v: 'yes', label: 'Yes' }, { v: 'no', label: 'Not yet' }, { v: 'unsure', label: 'I’m not sure what it means' } ] },
  { id: 'church', q: 'Are you part of a local church?', options: [
    { v: 'yes', label: 'Yes, I go regularly' }, { v: 'some', label: 'Sometimes' }, { v: 'no', label: 'Not yet' } ] },
  { id: 'pace', q: 'How much time can you give each day?', options: [
    { v: '5', label: 'About 5 minutes', hint: 'A gentle pace' },
    { v: '15', label: 'About 15 minutes', hint: 'A steady pace' },
    { v: '30', label: '30 minutes or more', hint: 'A faster pace' } ] },
];

const PACE: Record<string, number> = { '5': 1.5, '15': 1, '30': 0.75 };
const BASE_WEEKS = [8, 12, 16, 8];

export function stageWeeks(pace?: string) {
  const m = PACE[pace ?? '15'] ?? 1;
  return BASE_WEEKS.map((w) => Math.round(w * m));
}

export function pathNotes(a: Record<string, string>): string[] {
  const out: string[] = [];
  if (a.bapt === 'yes') out.push('You’re already baptized, so Made New will ask you to tell your baptism story instead.');
  if (a.bapt !== 'yes') out.push('Made New will walk you toward water baptism, your first big milestone.');
  if (a.church !== 'yes') out.push('The Table and The Circle will help you find a church family.');
  out.push('Invite a friend or mentor to walk with you from Me → Discipleship partner.');
  if (a.stage === 'back') out.push('Welcome home. Turn Around is a great place to start fresh.');
  return out;
}
