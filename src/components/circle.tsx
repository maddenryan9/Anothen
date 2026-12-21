import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { StreakGlyph } from '@/components/streak';
import { Button, Glass } from '@/components/ui';
import { STAGE_BY_ID, STEPS } from '@/content';
import { success, tap } from '@/lib/feel';
import { activeLabel, MAX_CIRCLE, useCircle, type Friend } from '@/lib/circle';
import { C, F, STAGE_LOOK } from '@/lib/theme';

const MAG = C.magenta;

/** A friend's initial inside a ring that fills with their lesson steps, in their stage color. */
export function FriendAvatar({ f, size = 44 }: { f: Friend; size?: number }) {
  const color = f.current ? STAGE_LOOK[f.current.stage].color : C.gold;
  const r = size / 2 - 2, circ = 2 * Math.PI * r;
  const frac = f.current ? f.stepsDone / STEPS.length : 1;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(190,255,150,0.14)" strokeWidth={2.5} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round"
          strokeDasharray={`${circ * frac} ${circ}`} />
      </Svg>
      <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: size * 0.4 }}>{f.name[0]?.toUpperCase()}</Text>
    </View>
  );
}

export function whereLabel(f: Friend) {
  if (!f.current) return 'Finished all 25 lessons';
  return `Lesson ${f.current.num} · ${f.current.title}`;
}

function StreakPill({ n }: { n: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: n ? 1 : 0.45 }}>
      <StreakGlyph size={14} on={n > 0} />
      <Text style={{ fontFamily: F.bodyBold, color: C.ink, fontSize: 13 }}>{n}</Text>
    </View>
  );
}

export function FriendRow({ f }: { f: Friend }) {
  return (
    <Pressable onPress={() => { tap(); router.push({ pathname: '/friend/[id]', params: { id: f.id } }); }}
      accessibilityRole="button" accessibilityLabel={`${f.name}, ${whereLabel(f)}, ${f.streak}-day streak`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.7 : 1 })}>
      <FriendAvatar f={f} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>{f.name}</Text>
        <Text numberOfLines={1} style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>
          {whereLabel(f)}{f.current ? ` · step ${Math.min(f.stepsDone + 1, STEPS.length)} of ${STEPS.length}` : ''}
        </Text>
      </View>
      <StreakPill n={f.streak} />
    </Pressable>
  );
}

// ---------- Today: "Who are you growing with?" ----------
export function GrowingWithCard() {
  const c = useCircle();
  const [note, setNote] = useState('');
  if (!c.loaded) return null;
  const cheer = c.cheers[0];

  async function invite() {
    setNote('');
    if (c.needsAccount) { router.push('/signup'); return; }
    try { if ((await c.invite()) === 'copied') setNote('Invite copied. Paste it into a text.'); }
    catch (e) { setNote(e instanceof Error ? e.message : 'Something went wrong.'); }
  }

  if (!c.friends.length) {
    const waiting = c.invites.length > 0;
    return (
      <Glass accent="rgba(255,43,214,0.38)" style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <EmptyFaces />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 19, lineHeight: 24 }}>Who are you growing with?</Text>
            <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 14, lineHeight: 20 }}>
              {c.needsAccount ? 'Create a free account, then invite a friend. You’ll see each other’s progress.' : waiting ? 'Invite sent. When they join, you’ll see each other’s progress here.' : 'Invite a friend to do this together. You’ll see each other’s progress.'}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button small kind="magenta" title={waiting ? 'Send it again' : 'Invite someone'} onPress={invite} style={{ flex: 1 }} />
          {waiting && !c.live ? <Button small kind="ghost" title="Preview: they joined" onPress={() => { success(); c.previewAccepted(); }} style={{ flex: 1 }} /> : null}
        </View>
        {note ? <Text style={{ fontFamily: F.bodySemi, color: C.mint, fontSize: 13 }}>{note}</Text> : null}
      </Glass>
    );
  }

  const shown = c.friends.slice(0, 3);
  const more = c.friends.length - shown.length;
  return (
    <Glass accent="rgba(255,43,214,0.38)" style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: F.bodyBold, color: MAG, fontSize: 12, letterSpacing: 1.6 }}>GROWING WITH</Text>
        <Pressable onPress={() => { tap(); router.push('/circle'); }} hitSlop={10}>
          <Text style={{ fontFamily: F.bodyBold, color: C.ink, fontSize: 13 }}>{c.friends.length < MAX_CIRCLE ? '+ Invite' : 'See all →'}</Text>
        </Pressable>
      </View>
      {cheer ? (
        <Pressable onPress={() => { success(); c.seeCheer(cheer.id); }} accessibilityRole="button" accessibilityLabel={`${cheer.fromName}: ${cheer.body}. Tap to say Amen`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 12, backgroundColor: 'rgba(255,43,214,0.10)', borderWidth: 1, borderColor: 'rgba(255,43,214,0.3)' }}>
          <Text style={{ flex: 1, fontFamily: F.body, color: C.ink, fontSize: 14 }}>
            <Text style={{ fontFamily: F.bodyBold }}>{cheer.fromName}</Text>  {cheer.body}
          </Text>
          <Text style={{ fontFamily: F.bodyBold, color: MAG, fontSize: 13 }}>Amen</Text>
        </Pressable>
      ) : null}
      {shown.map((f) => <FriendRow key={f.linkId} f={f} />)}
      {more > 0 ? (
        <Pressable onPress={() => router.push('/circle')}><Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>+{more} more</Text></Pressable>
      ) : null}
    </Glass>
  );
}

/** Three faint, overlapping avatar slots: the "who?" picture for the empty card. */
function EmptyFaces() {
  return (
    <View style={{ width: 78, height: 44 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{
          position: 'absolute', left: [0, 17, 44][i], top: i === 1 ? 0 : 6, width: i === 1 ? 44 : 34, height: i === 1 ? 44 : 34, borderRadius: 22,
          borderWidth: 1.5, borderStyle: 'dashed', borderColor: i === 1 ? MAG : 'rgba(255,43,214,0.35)', backgroundColor: C.bg,
          alignItems: 'center', justifyContent: 'center', zIndex: i === 1 ? 2 : 1,
        }}>
          {i === 1 ? <Text style={{ fontFamily: F.displayHeavy, color: MAG, fontSize: 20, marginTop: -2 }}>+</Text> : null}
        </View>
      ))}
    </View>
  );
}

export const stageName = (f: Friend) => (f.current ? `${STAGE_BY_ID[f.current.stage].land} · ${STAGE_BY_ID[f.current.stage].name}` : 'Beacon · Multiplying');
export { activeLabel };
