import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { Platform, Share } from 'react-native';

import { LESSONS, LESSON_BY_ID, STEPS, type Lesson } from '@/content';
import { localDay, useStore } from './store';
import { appUrl, supabase } from './supabase';

// "Who are you growing with?"
// Two people agree to grow together, and from then on each sees the other's progress:
// current lesson and step, stage, lessons done, streak and when they were last active.
// Journals, prayers, quiz answers, verse practice and the prayer list are never shared.
// Up to MAX_CIRCLE people. Either person can end it at any time, quietly.

export const MAX_CIRCLE = 5;

export type Friend = {
  linkId: string;
  id: string;
  name: string;
  since: string;
  lessonsDone: number;
  /** The lesson they are on now (the first one not finished). */
  current?: Lesson;
  stepsDone: number;
  streak: number;
  lastActive?: string;
};
export type Invite = { code: string; at: string };
export type Cheer = { id: string; fromName: string; body: string; at: string };

export const CHEERS = ['🙏 Praying for you today', '🔥 Keep going, you’ve got this', '🎉 So proud of you'];

export const SHARED = ['Which lesson you’re on and your step', 'Your stage on the mountain', 'How many lessons you’ve finished', 'Your streak and when you were last active'];
export const PRIVATE = ['Your journal and My Story', 'Your prayers and prayer list', 'Your quiz answers and verse practice'];

// ---------- link + message ----------
export const inviteLink = (code: string) => `${appUrl()}/join/${code}`;
export const prettyCode = (c: string) => (c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c);
export const cleanCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function inviteMessage(name: string, code: string) {
  return `${name ? `It’s ${name}. ` : ''}I’m growing in my faith with Anothen, one short lesson a day. Will you grow with me? We’ll see each other’s progress and cheer each other on (our journals stay private).\n\nTap to join: ${inviteLink(code)}\nOr enter code ${prettyCode(code)} in the app.`;
}

/** Opens the share sheet (or copies on desktop web). Returns 'copied' when it copied instead. */
export async function shareInvite(name: string, code: string): Promise<'shared' | 'copied'> {
  const message = inviteMessage(name, code);
  if (Platform.OS === 'web') {
    const nav = globalThis.navigator as Navigator | undefined;
    if (nav?.share) { await nav.share({ text: message }).catch(() => {}); return 'shared'; }
    if (nav?.clipboard) await nav.clipboard.writeText(message).catch(() => {});
    return 'copied';
  }
  await Share.share({ message });
  return 'shared';
}

// ---------- an invite opened before the app was set up ----------
const PENDING = 'anothen-pending-invite';
export const savePendingInvite = (code: string) => AsyncStorage.setItem(PENDING, cleanCode(code)).catch(() => {});
export const takePendingInvite = async () => {
  const c = await AsyncStorage.getItem(PENDING).catch(() => null);
  if (c) await AsyncStorage.removeItem(PENDING).catch(() => {});
  return c;
};

// ---------- small shared store so Today, Me and the circle screens agree ----------
type CircleData = { loaded: boolean; friends: Friend[]; invites: Invite[]; cheers: Cheer[] };
let data: CircleData = { loaded: false, friends: [], invites: [], cheers: [] };
const subs = new Set<() => void>();
const set = (fn: (d: CircleData) => CircleData) => { data = fn(data); subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let loadedFor: string | null = null;
let channel: RealtimeChannel | null = null;

// ---------- "on this device" preview mode ----------
// With no accounts switched on, the circle is a preview: invites make a sample code and
// "Preview: they accepted" adds a sample friend so the whole flow can be tried.
const DEMO_KEY = 'anothen-circle-demo';
const DAY = 86_400_000;
const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();
export const DEMO_CODE = 'GROW2GTH';
const DEMO_PEOPLE: Omit<Friend, 'linkId' | 'since'>[] = [
  { id: 'demo-marcus', name: 'Marcus', lessonsDone: 3, current: LESSONS[3], stepsDone: 2, streak: 6, lastActive: ago(0) },
  { id: 'demo-maya', name: 'Maya', lessonsDone: 7, current: LESSONS[7], stepsDone: 4, streak: 12, lastActive: ago(1) },
  { id: 'demo-jordan', name: 'Jordan', lessonsDone: 1, current: LESSONS[1], stepsDone: 0, streak: 0, lastActive: ago(4) },
  { id: 'demo-grace', name: 'Grace', lessonsDone: 12, current: LESSONS[12], stepsDone: 5, streak: 30, lastActive: ago(0) },
  { id: 'demo-eli', name: 'Eli', lessonsDone: 5, current: LESSONS[5], stepsDone: 1, streak: 2, lastActive: ago(2) },
];
async function saveDemo() {
  await AsyncStorage.setItem(DEMO_KEY, JSON.stringify({ friends: data.friends, invites: data.invites, cheers: data.cheers })).catch(() => {});
}
/** The name shown on a join link in preview mode. */
export const demoInviterName = (code: string) => (cleanCode(code) === DEMO_CODE ? 'Marcus' : 'Your friend');

// ---------- the hook ----------
type Row = {
  link_id: string; friend_id: string; name: string; since: string; completed_lessons: string[] | null;
  current_lesson_id: string | null; current_steps: Record<string, boolean> | null;
  streak: number | null; streak_day: string | null; last_active: string | null;
};

function liveStreak(streak: number | null, day: string | null) {
  if (!streak || !day) return 0;
  // A streak last written more than a day ago has lapsed (grace only covers one gap).
  const yesterday = localDay(new Date(Date.now() - DAY));
  return day >= yesterday ? streak : 0;
}

export function useCircle() {
  const { session, state } = useStore();
  const uid = session?.user.id;
  const live = !!(supabase && uid);
  const d = useSyncExternalStore(subscribe, () => data, () => data);

  const load = useCallback(async () => {
    if (live && supabase && uid) {
      const [c, inv, ch] = await Promise.all([
        supabase.rpc('my_circle'),
        supabase.from('circle_invites').select('code, created_at').is('used_by', null).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }),
        supabase.from('encouragements').select('id, from_name, body, created_at').eq('to_id', uid).is('seen_at', null).order('created_at', { ascending: false }).limit(10),
      ]);
      const friends = ((c.data ?? []) as Row[]).map((r): Friend => {
        const done = new Set(r.completed_lessons ?? []);
        const curId = r.current_lesson_id ?? LESSONS.find((x) => !done.has(x.id))?.id;
        return {
          linkId: r.link_id, id: r.friend_id, name: r.name, since: r.since, lessonsDone: done.size,
          current: curId ? LESSON_BY_ID[curId] : undefined,
          stepsDone: STEPS.filter((s) => r.current_steps?.[s.key]).length,
          streak: liveStreak(r.streak, r.streak_day), lastActive: r.last_active ?? undefined,
        };
      });
      set(() => ({
        loaded: true, friends,
        invites: (inv.data ?? []).map((r) => ({ code: r.code, at: r.created_at })),
        cheers: (ch.data ?? []).map((r) => ({ id: r.id, fromName: r.from_name || 'A friend', body: r.body, at: r.created_at })),
      }));
    } else if (supabase) {
      // Accounts are on but nobody is signed in: nothing to show until they make one.
      set(() => ({ loaded: true, friends: [], invites: [], cheers: [] }));
    } else {
      const raw = await AsyncStorage.getItem(DEMO_KEY).catch(() => null);
      const saved = raw ? JSON.parse(raw) : {};
      const friends = ((saved.friends ?? []) as Friend[]).map((f) => ({ ...f, current: f.current ? LESSON_BY_ID[f.current.id] : undefined }));
      set(() => ({ loaded: true, friends, invites: saved.invites ?? [], cheers: saved.cheers ?? [] }));
    }
  }, [live, uid]);

  useEffect(() => {
    // Load once per account (or once on this device), however many screens use the circle.
    const key = live ? uid! : 'device';
    if (loadedFor === key) return;
    loadedFor = key;
    load();
    if (channel) { channel.unsubscribe(); channel = null; }
    if (live && supabase) {
      channel = supabase.channel(`circle:${uid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'encouragements', filter: `to_id=eq.${uid}` }, () => load())
        .subscribe();
    }
  }, [load, live, uid]);

  const createInvite = useCallback(async (): Promise<string> => {
    if (data.friends.length >= MAX_CIRCLE) throw new Error(`You’re growing with ${MAX_CIRCLE} people already. Remove someone to invite someone new.`);
    if (live && supabase) {
      const { data: code, error } = await supabase.rpc('create_circle_invite');
      if (error) throw new Error(error.message);
      set((x) => ({ ...x, invites: [{ code: code as string, at: new Date().toISOString() }, ...x.invites] }));
      return code as string;
    }
    set((x) => ({ ...x, invites: [{ code: DEMO_CODE, at: new Date().toISOString() }] }));
    await saveDemo();
    return DEMO_CODE;
  }, [live]);

  /** Invite someone: make a code and open the share sheet. */
  const invite = useCallback(async () => {
    const code = data.invites[0]?.code ?? (await createInvite());
    return shareInvite(state.name, code);
  }, [createInvite, state.name]);

  const cancelInvite = useCallback(async (code: string) => {
    set((x) => ({ ...x, invites: x.invites.filter((i) => i.code !== code) }));
    if (live && supabase) await supabase.from('circle_invites').delete().eq('code', code);
    else await saveDemo();
  }, [live]);

  const peek = useCallback(async (code: string): Promise<{ name: string; status: 'ok' | 'used' | 'expired' | 'missing' }> => {
    if (!supabase) return { name: demoInviterName(code), status: 'ok' };
    const { data: rows } = await supabase.rpc('peek_circle_invite', { p_code: cleanCode(code) });
    const r = (rows as { inviter_name: string; status: 'ok' | 'used' | 'expired' }[] | null)?.[0];
    return r ? { name: r.inviter_name, status: r.status } : { name: '', status: 'missing' };
  }, []);

  /** Accept an invite. Returns the inviter's first name. */
  const accept = useCallback(async (code: string): Promise<string> => {
    if (live && supabase) {
      const { data: name, error } = await supabase.rpc('accept_circle_invite', { p_code: cleanCode(code) });
      if (error) throw new Error(error.message);
      await load();
      return name as string;
    }
    // Preview: any code adds a sample friend.
    addDemoFriend(demoInviterName(code) === 'Marcus' ? 'Marcus' : undefined);
    await saveDemo();
    return data.friends.at(-1)?.name ?? 'your friend';
  }, [live, load]);

  /** Preview mode only: pretend the person you invited said yes. */
  const previewAccepted = useCallback(async () => {
    addDemoFriend();
    set((x) => ({ ...x, invites: [] }));
    await saveDemo();
  }, []);

  const remove = useCallback(async (f: Friend) => {
    set((x) => ({ ...x, friends: x.friends.filter((y) => y.linkId !== f.linkId) }));
    if (live && supabase) await supabase.from('circle_links').delete().eq('id', f.linkId);
    else await saveDemo();
  }, [live]);

  const cheer = useCallback(async (f: Friend, body: string) => {
    if (!live || !supabase || !uid) return; // preview: nothing to send to
    const { error } = await supabase.from('encouragements').insert({ from_id: uid, to_id: f.id, from_name: state.name, body });
    if (error) throw new Error(error.message);
  }, [live, uid, state.name]);

  const seeCheer = useCallback(async (id: string) => {
    set((x) => ({ ...x, cheers: x.cheers.filter((c) => c.id !== id) }));
    if (live && supabase) await supabase.from('encouragements').update({ seen_at: new Date().toISOString() }).eq('id', id);
    else await saveDemo();
  }, [live]);

  return {
    live, needsAccount: !!supabase && !uid, ...d, full: d.friends.length >= MAX_CIRCLE,
    load, invite, createInvite, cancelInvite, peek, accept, previewAccepted, remove, cheer, seeCheer,
  };
}

function addDemoFriend(name?: string) {
  const taken = new Set(data.friends.map((f) => f.id));
  const base = DEMO_PEOPLE.find((p) => (name ? p.name === name : !taken.has(p.id)) && !taken.has(p.id));
  if (!base || data.friends.length >= MAX_CIRCLE) return;
  const f: Friend = { ...base, linkId: `link-${base.id}`, since: new Date().toISOString() };
  // A first cheer from them, so the preview shows what a cheer looks like on Today.
  const welcome: Cheer = { id: `cheer-${base.id}`, fromName: base.name, body: CHEERS[1], at: new Date().toISOString() };
  set((x) => ({ ...x, friends: [...x.friends, f], cheers: x.friends.length ? x.cheers : [welcome, ...x.cheers] }));
}

// ---------- display helpers ----------
export function activeLabel(iso?: string) {
  if (!iso) return 'Not started yet';
  const days = Math.floor((new Date(localDay()).getTime() - new Date(localDay(new Date(iso))).getTime()) / DAY);
  return days <= 0 ? 'Active today' : days === 1 ? 'Active yesterday' : `Active ${days} days ago`;
}
