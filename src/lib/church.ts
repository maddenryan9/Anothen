import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { Platform, Share } from 'react-native';

import { cleanCode } from './circle';
import { useStore } from './store';
import { PUBLIC_URL, supabase } from './supabase';

// Church groups: a pastor shares one link or QR code, and whoever opens it can choose to join.
// The pastor sees names and how many have joined, nothing else. Members see only the church's name.

export type Church =
  | { role: 'pastor'; name: string; code: string; count: number }
  | { role: 'member'; name: string; pastor: string; myName: string };
export type Member = { id: string; name: string };

export const PASTOR_SEES = ['The name you enter here'];
export const PASTOR_NEVER_SEES = ['Your lessons, progress and streak', 'Your journal and prayers', 'Your email address', 'When you use the app'];

export const churchLink = (code: string) => `${PUBLIC_URL}/church/${code}`;

/** Opens the share sheet (or copies on desktop web). */
export async function shareChurch(name: string, code: string): Promise<'shared' | 'copied' | 'failed'> {
  const message = `Join ${name} on Anothen and grow in your faith with short lessons, Scripture and prayer, one step a day.\n\n${churchLink(code)}`;
  if (Platform.OS === 'web') {
    const nav = globalThis.navigator as Navigator | undefined;
    if (nav?.share) { await nav.share({ text: message }).catch(() => {}); return 'shared'; }
    try { await nav!.clipboard.writeText(message); return 'copied'; } catch { return 'failed'; }
  }
  await Share.share({ message });
  return 'shared';
}

// ---------- someone tapped Join before they had an account ----------
// They already said yes and typed their name, so the join finishes by itself once they've signed up.
const PENDING = 'anothen-pending-church';
const KEEP = 7 * 86_400_000;
export type PendingChurch = { code: string; name: string; at: number };
export const savePendingChurch = (code: string, name: string) =>
  AsyncStorage.setItem(PENDING, JSON.stringify({ code: cleanCode(code), name, at: Date.now() })).catch(() => {});
export const clearPendingChurch = () => AsyncStorage.removeItem(PENDING).catch(() => {});
export async function pendingChurch(): Promise<PendingChurch | null> {
  try {
    const p = JSON.parse((await AsyncStorage.getItem(PENDING)) ?? 'null') as PendingChurch | null;
    return p && Date.now() - p.at < KEEP ? p : null;
  } catch { return null; }
}

// ---------- shared between Me and the church screens ----------
type Data = { uid: string | null; loaded: boolean; failed: boolean; church: Church | null };
const EMPTY: Data = { uid: null, loaded: false, failed: false, church: null };
let data = EMPTY;
const subs = new Set<() => void>();
const set = (d: Data) => { data = d; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

type Row = { role: 'pastor' | 'member'; church_name: string; pastor_name: string | null; my_name: string | null; code: string | null; member_count: number | null };

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Accounts aren’t switched on yet.');
  const { data: res, error } = await supabase.rpc(fn, args);
  // P0001 is a message our own database functions wrote for people to read.
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'We couldn’t reach the server. Check your connection and try again.');
  return res as T;
}

export const peekChurch = async (code: string) =>
  (await rpc<{ church_name: string; pastor_name: string }[]>('peek_church', { p_code: cleanCode(code) }))[0] ?? null;
export const churchMembers = async () =>
  (await rpc<{ member_id: string; name: string }[]>('my_church_members')).map((r): Member => ({ id: r.member_id, name: r.name }));

export function useChurch() {
  const { session } = useStore();
  const uid = session?.user.id ?? null;
  const d = useSyncExternalStore(subscribe, () => data, () => data);

  const load = useCallback(async () => {
    if (!uid) return;
    try {
      const r = (await rpc<Row[]>('my_church'))[0];
      const church: Church | null = !r ? null
        : r.role === 'pastor' ? { role: 'pastor', name: r.church_name, code: r.code ?? '', count: r.member_count ?? 0 }
          : { role: 'member', name: r.church_name, pastor: r.pastor_name ?? '', myName: r.my_name ?? '' };
      set({ uid, loaded: true, failed: false, church });
    } catch {
      set({ uid, loaded: true, failed: true, church: data.uid === uid ? data.church : null });
    }
  }, [uid]);

  useEffect(() => {
    if (!uid || data.uid === uid) return;
    set({ ...EMPTY, uid }); // claims the load, so other screens don't repeat it
    load();
  }, [uid, load]);

  const join = useCallback(async (code: string, name: string) => {
    const church = await rpc<string>('join_church', { p_code: cleanCode(code), p_name: name });
    await load();
    return church;
  }, [load]);
  const leave = useCallback(async () => { await rpc('leave_church'); await load(); }, [load]);
  const removeMember = useCallback(async (id: string) => { await rpc('remove_church_member', { p_member: id }); await load(); }, [load]);

  // Never show one person's church to the next person who signs in on this device.
  const mine = uid && d.uid === uid ? d : EMPTY;
  return { church: mine.church, loaded: !uid || mine.loaded, failed: mine.failed, load, join, leave, removeMember };
}
