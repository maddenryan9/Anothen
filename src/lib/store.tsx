import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { LESSONS, STAGES, STEPS, type Lesson, type StepKey } from '@/content';
import { supabase } from './supabase';
import type { StageId } from './theme';

export type LessonProgress = {
  steps: Partial<Record<StepKey, true>>;
  quiz: Record<string, boolean>; // question index -> revealed and marked
  challenge: { level?: string; required?: boolean };
  talk?: string;
  completedAt?: string;
};
export type JournalEntry = { reflection: string; testimony: string; updatedAt: string };
export type MomentEntry = { id: string; answer: string; doneAt: string };
export type PrayerTag = 'family' | 'friend' | 'lost' | 'me' | 'other';
export type PrayerItem = {
  id: string; name: string; request: string; tag: PrayerTag;
  createdAt: string; prayed: number; lastPrayed?: string;
  answeredAt?: string; answer?: string;
};
// Tools tab data (kept on this device for now).
export type ToolsState = {
  prayers: PrayerItem[];
  verses: Record<string, { level: number; seen: string }>; // memory verse ref -> mastery 0..3
  reading: Record<string, number[]>; // 'bible' -> plan chapter indexes read
  pace: number; // chapters a day: 1, 2 or 3
  readLog: Record<string, number>; // yyyy-mm-dd -> chapters read that day
  gospel: { shown: number; yes: number };
  seasons: Record<string, SeasonProgress>; // 'fire-2027' -> joined + days done
};
export type SeasonProgress = { joined?: string; done: number[] };

export type AppState = {
  name: string;
  email: string;
  answers: Record<string, string>;
  onboarded: boolean;
  progress: Record<string, LessonProgress>;
  journal: Record<string, JournalEntry>;
  activeDays: string[]; // yyyy-mm-dd days with any activity (for grace streaks)
  moments: Record<string, MomentEntry>; // local yyyy-mm-dd -> today's 60-second moment
  sound: boolean;
  tools: ToolsState;
};

const KEY = 'anothen-v1';
const fresh = (): AppState => ({
  name: '', email: '', answers: {}, onboarded: false, progress: {}, journal: {}, activeDays: [], moments: {}, sound: true,
  tools: freshTools(),
});
export const freshTools = (): ToolsState => ({ prayers: [], verses: {}, reading: {}, pace: 1, readLog: {}, gospel: { shown: 0, yes: 0 }, seasons: {} });
const emptyProgress = (): LessonProgress => ({ steps: {}, quiz: {}, challenge: {} });
// The person's local calendar day, yyyy-mm-dd.
export function localDay(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const today = () => localDay();

type Ctx = {
  ready: boolean;
  /** False while a signed-in account's cloud data is still loading. */
  synced: boolean;
  state: AppState;
  session: Session | null;
  update: (fn: (s: AppState) => void) => void;
  /** Change Tools data (prayer list, verses, reading). Saved on this device. */
  updateTools: (fn: (t: ToolsState) => void) => void;
  progressOf: (id: string) => LessonProgress;
  setStep: (lessonId: string, step: StepKey, on: boolean) => void;
  patchProgress: (lessonId: string, fn: (p: LessonProgress) => void) => void;
  saveJournal: (lessonId: string, entry: Partial<JournalEntry>) => void;
  completeLesson: (lessonId: string) => void;
  saveMoment: (momentId: string, answer: string) => void;
  signOut: () => Promise<void>;
  resetAll: () => Promise<void>;
  /** Deletes the signed-in account and everything saved with it. Throws if the server didn't do it. */
  deleteAccount: () => Promise<void>;
};

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(fresh);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [syncedFor, setSyncedFor] = useState<string | null>(null);
  const stateRef = useRef(state);
  const flushRef = useRef<() => Promise<void>>(async () => {});
  // Debounced write-through to Supabase.
  const pending = useRef<{ progress: Set<string>; journal: Set<string>; moment: Set<string>; profile: boolean }>({
    progress: new Set(), journal: new Set(), moment: new Set(), profile: false,
  });
  useEffect(() => { stateRef.current = state; }, [state]);

  // Load local copy first so the app opens instantly, even offline.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          setState({ ...fresh(), ...saved, tools: { ...freshTools(), ...saved.tools } });
        }
      } catch {}
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  // Supabase session + pull cloud progress on sign-in.
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return;
    const uid = session.user.id;
    (async () => {
      const [prof, prog, jour, mom] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('lesson_progress').select('*').eq('user_id', uid),
        supabase.from('journal_entries').select('*').eq('user_id', uid),
        supabase.from('daily_moments').select('*').eq('user_id', uid).order('day', { ascending: false }).limit(60),
      ]);
      // A brand-new account on a device that already has progress: send that progress up.
      const local = stateRef.current;
      const cloudEmpty = !(prof.data?.answers && Object.keys(prof.data.answers).length) && !(prog.data ?? []).length;
      if (cloudEmpty && local.onboarded) {
        pending.current.profile = true;
        Object.keys(local.progress).forEach((id) => pending.current.progress.add(id));
        Object.keys(local.journal).forEach((id) => pending.current.journal.add(id));
        Object.keys(local.moments).forEach((d) => pending.current.moment.add(d));
      }
      setState((s) => {
        const n = { ...s, email: session.user.email ?? s.email };
        if (prof.data) {
          n.name = prof.data.display_name || s.name;
          if (prof.data.answers && Object.keys(prof.data.answers).length) {
            n.answers = prof.data.answers;
            n.onboarded = true;
          }
        }
        const progress = { ...s.progress };
        for (const r of prog.data ?? []) {
          progress[r.lesson_id] = {
            steps: r.steps ?? {}, quiz: r.quiz ?? {}, challenge: r.challenge ?? {},
            talk: r.talk ?? undefined, completedAt: r.completed_at ?? undefined,
          };
        }
        const journal = { ...s.journal };
        for (const r of jour.data ?? []) {
          journal[r.lesson_id] = { reflection: r.reflection, testimony: r.testimony, updatedAt: r.updated_at };
        }
        const moments = { ...s.moments };
        for (const r of mom.data ?? []) moments[r.day] = { id: r.moment_id, answer: r.answer, doneAt: r.created_at };
        const activeDays = [...new Set([...s.activeDays, ...Object.keys(moments)])].sort().slice(-400);
        return { ...n, progress, journal, moments, activeDays };
      });
      setSyncedFor(uid);
      if (cloudEmpty && local.onboarded) setTimeout(() => flushRef.current(), 0);
    })();
  }, [session]);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flush = useCallback(async () => {
    if (!supabase || !session) return;
    const uid = session.user.id;
    const s = stateRef.current;
    const p = pending.current;
    pending.current = { progress: new Set(), journal: new Set(), moment: new Set(), profile: false };
    const jobs: PromiseLike<unknown>[] = [];
    // The people you grow with see your streak and when you were last active (never your answers or journal).
    const shared = { streak: streakInfo(s).count, streak_day: today(), last_active: new Date().toISOString() };
    if (p.profile) {
      jobs.push(supabase.from('profiles').update({ display_name: s.name, answers: s.answers, sound_on: s.sound, ...shared }).eq('id', uid));
    } else if (p.progress.size || p.moment.size) {
      jobs.push(supabase.from('profiles').update(shared).eq('id', uid));
    }
    if (p.progress.size) {
      jobs.push(supabase.from('lesson_progress').upsert([...p.progress].map((id) => {
        const r = s.progress[id] ?? emptyProgress();
        return { user_id: uid, lesson_id: id, steps: r.steps, quiz: r.quiz, challenge: r.challenge, talk: r.talk ?? null, completed_at: r.completedAt ?? null };
      })));
    }
    if (p.journal.size) {
      jobs.push(supabase.from('journal_entries').upsert([...p.journal].map((id) => ({
        user_id: uid, lesson_id: id, reflection: s.journal[id]?.reflection ?? '', testimony: s.journal[id]?.testimony ?? '',
      })), { onConflict: 'user_id,lesson_id' }));
    }
    if (p.moment.size) {
      jobs.push(supabase.from('daily_moments').upsert([...p.moment].filter((d) => s.moments[d]).map((d) => ({
        user_id: uid, day: d, moment_id: s.moments[d].id, answer: s.moments[d].answer,
      })), { onConflict: 'user_id,day' }));
    }
    await Promise.all(jobs);
  }, [session]);
  useEffect(() => { flushRef.current = flush; }, [flush]);
  const queue = useCallback((kind: 'progress' | 'journal' | 'moment' | 'profile', id?: string) => {
    if (!supabase) return;
    if (kind === 'profile') pending.current.profile = true;
    else if (id) pending.current[kind].add(id);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 800);
  }, [flush]);

  const update = useCallback((fn: (s: AppState) => void) => {
    setState((s) => { const n = structuredClone(s); fn(n); return n; });
    queue('profile');
  }, [queue]);

  const updateTools = useCallback((fn: (t: ToolsState) => void) => {
    setState((s) => { const n = structuredClone(s); fn(n.tools); return n; });
    queue('profile'); // keeps the streak your circle sees up to date
  }, [queue]);

  const touchDay = (s: AppState) => { const d = today(); if (!s.activeDays.includes(d)) s.activeDays = [...s.activeDays, d].slice(-400); };

  const patchProgress = useCallback((lessonId: string, fn: (p: LessonProgress) => void) => {
    setState((s) => {
      const n = structuredClone(s);
      const p = n.progress[lessonId] ?? emptyProgress();
      fn(p);
      n.progress[lessonId] = p;
      touchDay(n);
      return n;
    });
    queue('progress', lessonId);
  }, [queue]);

  const setStep = useCallback((lessonId: string, step: StepKey, on: boolean) => {
    patchProgress(lessonId, (p) => { if (on) p.steps[step] = true; else delete p.steps[step]; });
  }, [patchProgress]);

  const saveJournal = useCallback((lessonId: string, entry: Partial<JournalEntry>) => {
    setState((s) => {
      const n = structuredClone(s);
      const cur = n.journal[lessonId] ?? { reflection: '', testimony: '', updatedAt: '' };
      n.journal[lessonId] = { ...cur, ...entry, updatedAt: new Date().toISOString() };
      return n;
    });
    queue('journal', lessonId);
  }, [queue]);

  const completeLesson = useCallback((lessonId: string) => {
    patchProgress(lessonId, (p) => { p.completedAt = new Date().toISOString(); });
  }, [patchProgress]);

  const saveMoment = useCallback((momentId: string, answer: string) => {
    const d = today();
    setState((s) => {
      const n = structuredClone(s);
      n.moments[d] = { id: momentId, answer, doneAt: n.moments[d]?.doneAt ?? new Date().toISOString() };
      touchDay(n);
      return n;
    });
    queue('moment', d);
  }, [queue]);

  const signOut = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); await flush(); }
    if (supabase) await supabase.auth.signOut();
    setState(fresh());
  }, [flush]);

  const resetAll = useCallback(async () => {
    await AsyncStorage.removeItem(KEY);
    setState(fresh());
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!supabase || !session) throw new Error('Sign in first');
    // Finish any waiting save first, so nothing is written after the account is gone.
    if (timer.current) { clearTimeout(timer.current); timer.current = null; await flush(); }
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw new Error(error.message);
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    // Clear this device too: progress, prayer list, map position, pending invite and the old sign-in.
    const keys = await AsyncStorage.getAllKeys().catch(() => []);
    await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith('anothen-') || k.startsWith('sb-'))).catch(() => {});
    setSession(null);
    setState(fresh());
  }, [session, flush]);

  const value = useMemo<Ctx>(() => ({
    ready, synced: !session || syncedFor === session.user.id, state, session, update, updateTools, setStep, patchProgress, saveJournal, completeLesson, saveMoment, signOut, resetAll, deleteAccount,
    progressOf: (id) => state.progress[id] ?? emptyProgress(),
  }), [ready, syncedFor, state, session, update, updateTools, setStep, patchProgress, saveJournal, completeLesson, saveMoment, signOut, resetAll, deleteAccount]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}

// ---------- derived helpers ----------
export const isDone = (s: AppState, id: string) => !!s.progress[id]?.completedAt;
export const stepsDone = (s: AppState, id: string) => STEPS.filter((x) => s.progress[id]?.steps[x.key]).length;
export const canComplete = (s: AppState, l: Lesson) => stepsDone(s, l.id) === STEPS.length;

export function currentLesson(s: AppState): Lesson {
  return LESSONS.find((l) => !isDone(s, l.id)) ?? LESSONS[LESSONS.length - 1];
}
export function stageOpen(s: AppState, stage: StageId) {
  const i = STAGES.findIndex((x) => x.id === stage);
  return i <= 0 || STAGES[i - 1].lessons.every((id) => isDone(s, id));
}
export function lessonOpen(s: AppState, l: Lesson) {
  return isDone(s, l.id) || currentLesson(s).id === l.id;
}
export const doneCount = (s: AppState) => LESSONS.filter((l) => isDone(s, l.id)).length;

// "Light" grows as you progress. The map brightens with it.
export function lightLevel(s: AppState) {
  const cur = currentLesson(s);
  const partial = isDone(s, cur.id) ? 0 : stepsDone(s, cur.id) / STEPS.length;
  return Math.min(1, (doneCount(s) + partial) / LESSONS.length);
}

// Grace streak: a missed day is restored instead of resetting the streak.
// You get one restore, plus one more for every full week of streak.
export type DayMark = 'lit' | 'restored' | 'off' | 'today';
export type StreakInfo = {
  count: number;
  /** The last 7 days, oldest first, ending today. */
  week: { day: string; mark: DayMark }[];
  /** Restores still in hand before a missed day would end the streak. */
  restoresLeft: number;
  litToday: boolean;
  /** Yesterday was missed; doing something today restores it. */
  restoring: boolean;
  /** The next streak milestone and how far along you are (0..1). */
  goal: number;
  toGoal: number;
};
export const STREAK_GOALS = [3, 7, 21, 40, 100, 365];

export function streakInfo(s: AppState): StreakInfo {
  const days = new Set(s.activeDays);
  const todayKey = localDay();
  const litToday = days.has(todayKey);
  // Count as if today is lit, so a missed yesterday shows as "restore it today" instead of 0.
  days.add(todayKey);
  let streak = 0, graceUsed = 0;
  const restored = new Set<string>();
  const d = new Date();
  for (let i = 0; i < 400; i++) {
    const k = localDay(d);
    if (days.has(k)) streak++;
    else if (graceUsed < Math.floor(streak / 7) + 1) { graceUsed++; restored.add(k); }
    else break;
    d.setDate(d.getDate() - 1);
  }
  // The last restore before a break bridges nothing; give it back.
  const oldest = new Date(d); oldest.setDate(oldest.getDate() + 1);
  if (restored.has(localDay(oldest))) { restored.delete(localDay(oldest)); graceUsed--; }
  const count = streak - (litToday ? 0 : 1);
  const y = new Date(); y.setDate(y.getDate() - 1);
  const week: StreakInfo['week'] = [];
  for (let i = 6; i >= 0; i--) {
    const x = new Date(); x.setDate(x.getDate() - i);
    const k = localDay(x);
    week.push({ day: k, mark: i === 0 ? (litToday ? 'lit' : 'today') : s.activeDays.includes(k) ? 'lit' : restored.has(k) && count > 0 ? 'restored' : 'off' });
  }
  const restoresLeft = Math.max(0, Math.floor(streak / 7) + 1 - graceUsed);
  const goal = STREAK_GOALS.find((g) => g > count) ?? count + 100;
  const prev = [...STREAK_GOALS].reverse().find((g) => g <= count) ?? 0;
  return {
    count, week, restoresLeft, litToday,
    restoring: !litToday && count > 0 && restored.has(localDay(y)),
    goal, toGoal: (count - prev) / (goal - prev),
  };
}
export const graceStreak = (s: AppState) => streakInfo(s).count;

export function nextStep(s: AppState, l: Lesson): StepKey {
  return STEPS.find((x) => !s.progress[l.id]?.steps[x.key])?.key ?? 'challenge';
}
