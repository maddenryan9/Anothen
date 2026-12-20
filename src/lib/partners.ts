import { useCallback, useEffect, useId, useState } from 'react';

import { LESSONS, LESSON_BY_ID, STEPS } from '@/content';
import { localDay, useStore } from './store';
import { supabase } from './supabase';

// A discipleship partner is one friend or mentor who walks with you: they see your
// progress (never your journal or moment answers) and get nudged to encourage you.

export type Link = { id: string; role: 'partner' | 'disciple'; otherId: string; otherName: string };
export type Disciple = {
  id: string;
  name: string;
  lessonsDone: number;
  lastCompleted?: { title: string; at: string };
  current?: { lessonId: string; title: string; steps: number; since: string };
  lastActive: string;
  momentToday: boolean;
};
export type Encouragement = { id: string; fromId: string; fromName: string; toId: string; body: string; at: string; seen: boolean };

export const QUICK_NOTES = [
  'Thinking of you today. Keep going, you’re not alone.',
  'Praying for you this week. What can I pray about?',
  'So proud of you. God is doing something real in you.',
  'Want to grab coffee and talk about this week’s lesson?',
];

const DAY = 86_400_000;
const daysSince = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / DAY) : 999);

export type Status = { kind: 'celebrate' | 'nudge' | 'stuck' | 'ok'; label: string; detail: string };

// Which people need attention, and why.
export function statusOf(d: Disciple): Status {
  const idle = daysSince(d.lastActive);
  if (d.lastCompleted && daysSince(d.lastCompleted.at) <= 2)
    return { kind: 'celebrate', label: 'Celebrate', detail: `Just finished “${d.lastCompleted.title}”` };
  if (idle >= 3) return { kind: 'nudge', label: 'Needs a nudge', detail: `Hasn’t opened Anothen in ${idle} days` };
  if (d.current && daysSince(d.current.since) >= 10)
    return { kind: 'stuck', label: 'Stuck', detail: `On “${d.current.title}” for ${daysSince(d.current.since)} days, step ${d.current.steps + 1} of ${STEPS.length}` };
  return { kind: 'ok', label: 'On track', detail: idle === 0 ? (d.momentToday ? 'Active today, moment done' : 'Active today') : `Active ${idle} day${idle === 1 ? '' : 's'} ago` };
}

// ---------- sample data for "on this device" mode ----------
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
const demo = {
  links: [
    { id: 'demo-p', role: 'disciple', otherId: 'marcus', otherName: 'Marcus' },
    { id: 'demo-d1', role: 'partner', otherId: 'jordan', otherName: 'Jordan' },
    { id: 'demo-d2', role: 'partner', otherId: 'maya', otherName: 'Maya' },
  ] as Link[],
  disciples: [
    { id: 'jordan', name: 'Jordan', lessonsDone: 1, current: { lessonId: 'the-exchange', title: 'The Great Trade', steps: 2, since: ago(5) }, lastActive: ago(4), momentToday: false },
    { id: 'maya', name: 'Maya', lessonsDone: 4, lastCompleted: { title: 'Turn Around', at: ago(1) }, current: { lessonId: 'fire-power', title: 'Fire & Power', steps: 0, since: ago(1) }, lastActive: ago(0), momentToday: true },
  ] as Disciple[],
  inbox: [
    { id: 'demo-e1', fromId: 'marcus', fromName: 'Marcus', toId: 'me', body: 'Praying for you this week. What can I pray about?', at: ago(0), seen: false },
  ] as Encouragement[],
};

export function usePartners() {
  const { session, state } = useStore();
  const uid = session?.user.id;
  const live = !!(supabase && uid);
  const [links, setLinks] = useState<Link[]>(live ? [] : demo.links);
  const [disciples, setDisciples] = useState<Disciple[]>(live ? [] : demo.disciples);
  const [inbox, setInbox] = useState<Encouragement[]>(live ? [] : demo.inbox);
  const [loading, setLoading] = useState(live);
  const hookId = useId();

  const load = useCallback(async () => {
    if (!supabase || !uid) return;
    const [l, o, e] = await Promise.all([
      supabase.rpc('my_partnerships'),
      supabase.rpc('partner_overview'),
      supabase.from('encouragements').select('*').eq('to_id', uid).order('created_at', { ascending: false }).limit(20),
    ]);
    setLinks((l.data ?? []).map((r: { id: string; role: 'partner' | 'disciple'; other_id: string; other_name: string }) =>
      ({ id: r.id, role: r.role, otherId: r.other_id, otherName: r.other_name })));
    const today = localDay();
    setDisciples((o.data ?? []).map((r: {
      disciple_id: string; name: string; completed_lessons: string[]; last_completed_at: string | null;
      current_lesson_id: string | null; current_steps: Record<string, boolean> | null; current_since: string | null;
      last_active: string; last_moment_day: string | null;
    }) => {
      const done = new Set(r.completed_lessons ?? []);
      const lastDone = [...LESSONS].reverse().find((x) => done.has(x.id));
      const curId = r.current_lesson_id ?? LESSONS.find((x) => !done.has(x.id))?.id;
      return {
        id: r.disciple_id, name: r.name, lessonsDone: done.size, lastActive: r.last_active,
        lastCompleted: lastDone && r.last_completed_at ? { title: lastDone.title, at: r.last_completed_at } : undefined,
        current: curId ? {
          lessonId: curId, title: LESSON_BY_ID[curId]?.title ?? '',
          steps: STEPS.filter((s) => r.current_steps?.[s.key]).length, since: r.current_since ?? r.last_active,
        } : undefined,
        momentToday: r.last_moment_day === today,
      };
    }));
    setInbox((e.data ?? []).map((r) => ({ id: r.id, fromId: r.from_id, fromName: r.from_name || 'Your partner', toId: r.to_id, body: r.body, at: r.created_at, seen: !!r.seen_at })));
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    if (!supabase || !uid) return;
    const sb = supabase;
    // load() is async: state is set after the fetch resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const ch = sb.channel(`enc:${uid}:${hookId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'encouragements', filter: `to_id=eq.${uid}` }, () => load())
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [uid, load, hookId]);

  const createInvite = useCallback(async (): Promise<string> => {
    if (!supabase || !uid) return 'DEMO42';
    const { data, error } = await supabase.rpc('create_partner_invite');
    if (error) throw new Error(error.message);
    return data as string;
  }, [uid]);

  const acceptInvite = useCallback(async (code: string): Promise<string> => {
    if (!supabase || !uid) throw new Error('Partners need accounts, which aren’t switched on yet.');
    const { data, error } = await supabase.rpc('accept_partner_invite', { p_code: code });
    if (error) throw new Error(error.message);
    await load();
    return data as string;
  }, [uid, load]);

  const send = useCallback(async (toId: string, body: string) => {
    const text = body.trim();
    if (!text) return;
    if (!supabase || !uid) return; // sample mode: nothing to send to
    const { error } = await supabase.from('encouragements').insert({ from_id: uid, to_id: toId, from_name: state.name, body: text });
    if (error) throw new Error(error.message);
  }, [uid, state.name]);

  const markSeen = useCallback(async (id: string) => {
    setInbox((xs) => xs.map((x) => (x.id === id ? { ...x, seen: true } : x)));
    if (supabase && uid) await supabase.from('encouragements').update({ seen_at: new Date().toISOString() }).eq('id', id);
  }, [uid]);

  const unlink = useCallback(async (linkId: string) => {
    setLinks((xs) => xs.filter((x) => x.id !== linkId));
    if (supabase && uid) {
      await supabase.from('partnerships').delete().eq('id', linkId);
      await load();
    }
  }, [uid, load]);

  return {
    live, loading,
    partner: links.find((l) => l.role === 'disciple'), // the person walking with me
    walkingWith: links.filter((l) => l.role === 'partner'),
    disciples, inbox, unread: inbox.filter((x) => !x.seen),
    createInvite, acceptInvite, send, markSeen, unlink, reload: load,
  };
}
