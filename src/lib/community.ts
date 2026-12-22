import { useCallback, useEffect, useState } from 'react';

import { isDone, stageOpen, useStore, type AppState } from './store';
import { supabase } from './supabase';
import type { StageId } from './theme';

// Community (stage rooms + testimony wall) is hidden for now. Set to true to bring it all back;
// lesson 1's challenge wording in lessons.json used to point at the Garden room.
export const COMMUNITY_ON: boolean = false;

export type Room = { id: string; name: string; pinned: string; stage?: StageId };
export const ROOMS: Room[] = [
  { id: 'rooted', name: 'Garden room', pinned: 'What did God show you today?', stage: 'rooted' },
  { id: 'growing', name: 'Vineyard room', pinned: 'Who’s doing the prayer walk this week?', stage: 'growing' },
  { id: 'established', name: 'Ridge room', pinned: 'Share what God is setting you free from.', stage: 'established' },
  { id: 'sent', name: 'Summit room', pinned: 'Share your Go Light stories.', stage: 'sent' },
  { id: 'multiplying', name: 'Beacon room', pinned: 'Who are you discipling right now?', stage: 'multiplying' },
  { id: 'summit', name: 'Established circle', pinned: 'Only for those who finished Summit Story.' },
];

export const roomOpen = (s: AppState, r: Room) => (r.stage ? stageOpen(s, r.stage) : isDone(s, 'summit-story'));

export type Msg = { id: string; author: string; body: string; mine: boolean; leader?: boolean; at: string };
export type Testimony = { id: string; author: string; lessonId: string | null; stage: StageId | null; body: string; praise: number; praised: boolean; mine: boolean };

// Sample content shown until accounts (Supabase) are switched on.
const DEMO_MSGS: Record<string, [string, boolean, string][]> = {
  rooted: [['Marcus', true, 'Welcome to the Garden! Tell us your name and how you met Jesus.'], ['Maya', false, 'Got baptized Sunday! Still can’t stop smiling.'], ['Eli', false, 'Leaders prayed over me for Fire & Power last night. I can’t even explain the peace.'], ['Jordan', false, 'Can someone pray for me? First week back at work since I said yes to Jesus.']],
  growing: [['Grace', true, 'This week’s focus is Open Line. Post your prayer walk photos here.'], ['Sam', false, 'Did mine last night. Prayed for 14 houses.']],
  established: [['Marcus', true, 'Free Indeed sessions are this Wednesday. Who’s in?'], ['Leah', false, 'In. A little nervous, a lot hopeful.']],
  sent: [['Grace', true, 'Who did you share Jesus with this week?'], ['Ben', false, 'My barber! He wants to read John with me.']],
  multiplying: [['Grace', true, 'Who is one person you are walking with right now?']],
  summit: [['Marcus', true, 'Welcome to the Established circle. You made it. Who will you bring up the trail?']],
};
const DEMO_WALL: Testimony[] = [
  { id: 'w1', author: 'Maya', lessonId: 'made-new', stage: 'rooted', body: 'Baptized this Sunday with my mom watching. The old is gone.', praise: 24, praised: false, mine: false },
  { id: 'w2', author: 'Eli', lessonId: 'fire-power', stage: 'rooted', body: 'Leaders prayed over me and I was filled with the Holy Spirit. I have never felt peace like that.', praise: 31, praised: false, mine: false },
  { id: 'w3', author: 'Sam', lessonId: 'open-line', stage: 'growing', body: 'Prayed for my neighbor’s job on my prayer walk. She got the offer two days later.', praise: 18, praised: false, mine: false },
  { id: 'w4', author: 'Ben', lessonId: 'go-light', stage: 'sent', body: 'My barber said yes to reading John with me.', praise: 27, praised: false, mine: false },
];
const demoRooms: Record<string, Msg[]> = Object.fromEntries(Object.entries(DEMO_MSGS).map(([k, v]) => [k, v.map(([a, lead, b], i) => ({ id: `${k}${i}`, author: a, leader: lead, body: b, mine: false, at: '' }))]));
let demoWall = [...DEMO_WALL];

export function useRoom(roomId: string) {
  const { session, state } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>(() => (supabase ? [] : demoRooms[roomId] ?? []));
  const uid = session?.user.id;

  useEffect(() => {
    if (!supabase || !uid) return;
    const sb = supabase;
    const map = (r: { id: string; author_name: string; body: string; user_id: string; created_at: string }): Msg =>
      ({ id: r.id, author: r.author_name || 'Friend', body: r.body, mine: r.user_id === uid, at: r.created_at });
    sb.from('room_messages').select('*').eq('room_id', roomId).order('created_at', { ascending: false }).limit(100)
      .then(({ data }) => setMsgs((data ?? []).reverse().map(map)));
    const ch = sb.channel(`room:${roomId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${roomId}` },
        (p) => setMsgs((m) => (m.some((x) => x.id === (p.new as { id: string }).id) ? m : [...m, map(p.new as never)])))
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [roomId, uid]);

  const send = useCallback(async (body: string) => {
    const text = body.trim();
    if (!text) return;
    if (supabase && uid) {
      const { data, error } = await supabase.from('room_messages').insert({ room_id: roomId, user_id: uid, author_name: state.name, body: text }).select().single();
      if (!error && data) setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, { id: data.id, author: state.name, body: text, mine: true, at: data.created_at }]));
      return;
    }
    const msg: Msg = { id: String(Date.now()), author: state.name || 'You', body: text, mine: true, at: new Date().toISOString() };
    demoRooms[roomId] = [...(demoRooms[roomId] ?? []), msg];
    setMsgs(demoRooms[roomId]);
  }, [roomId, uid, state.name]);

  return { msgs, send, live: !!(supabase && uid) };
}

export function useWall() {
  const { session, state } = useStore();
  const uid = session?.user.id;
  const [items, setItems] = useState<Testimony[]>(() => (supabase ? [] : demoWall));

  const load = useCallback(async () => {
    if (!supabase || !uid) return;
    const [{ data }, { data: mine }] = await Promise.all([
      supabase.from('testimony_wall').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('testimony_praise').select('testimony_id').eq('user_id', uid),
    ]);
    const praised = new Set((mine ?? []).map((r) => r.testimony_id));
    setItems((data ?? []).map((r) => ({ id: r.id, author: r.author_name || 'Friend', lessonId: r.lesson_id, stage: r.stage_id, body: r.body, praise: r.praise_count, praised: praised.has(r.id), mine: r.user_id === uid })));
  }, [uid]);
  // load() is async: state is set after the fetch resolves, not synchronously.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const praise = useCallback(async (t: Testimony) => {
    const on = !t.praised;
    setItems((xs) => xs.map((x) => (x.id === t.id ? { ...x, praised: on, praise: x.praise + (on ? 1 : -1) } : x)));
    if (supabase && uid) {
      if (on) await supabase.from('testimony_praise').insert({ testimony_id: t.id, user_id: uid });
      else await supabase.from('testimony_praise').delete().eq('testimony_id', t.id).eq('user_id', uid);
    } else {
      demoWall = demoWall.map((x) => (x.id === t.id ? { ...x, praised: on, praise: x.praise + (on ? 1 : -1) } : x));
    }
  }, [uid]);

  const post = useCallback(async (body: string, lessonId: string | null, stage: StageId | null) => {
    const text = body.trim();
    if (!text) return;
    if (supabase && uid) {
      await supabase.from('testimonies').insert({ user_id: uid, author_name: state.name, lesson_id: lessonId, body: text });
      await load();
      return;
    }
    const t: Testimony = { id: String(Date.now()), author: state.name || 'You', lessonId, stage, body: text, praise: 0, praised: false, mine: true };
    demoWall = [t, ...demoWall];
    setItems(demoWall);
  }, [uid, state.name, load]);

  return { items, praise, post, live: !!(supabase && uid) };
}
