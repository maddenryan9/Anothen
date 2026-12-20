import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Burst, Ripples, Rise, useLoop } from '@/components/tools-ui';
import { Glass } from '@/components/ui';
import { STAGE_BY_ID, STAGES, memoryOf } from '@/content';
import { success, tap } from '@/lib/feel';
import { currentLesson, graceStreak, isDone, useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';
import { PHASES, chapterRef, rangeRef } from '@/content/bible';
import { MASTERED, TAGS, activePrayers, markRead, nextChapter, prayForToday, prayedToday, todaysChapters } from '@/lib/tools';

const TAG_COLOR = Object.fromEntries(TAGS.map((t) => [t.id, t.color]));

// Everything under "Today's step": the day's verse, people, chapter, progress and a nudge to share.
export function TodayCards() {
  return (
    <View style={{ gap: 12 }}>
      <Rise delay={80}><VerseOfDay /></Rise>
      <Rise delay={160}><PrayToday /></Rise>
      <Rise delay={240}><ReadToday /></Rise>
      <Rise delay={320}><Progress /></Rise>
      <Rise delay={400}><ShareNudge /></Rise>
    </View>
  );
}

function Label({ children, color }: { children: string; color: string }) {
  return <Text style={{ fontFamily: F.bodyBold, color, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase' }}>{children}</Text>;
}

function VerseOfDay() {
  const { state } = useStore();
  const l = currentLesson(state);
  const m = memoryOf(l);
  const level = state.tools.verses[m.ref]?.level ?? 0;
  const CY = '#7df9ff';
  return (
    <Pressable onPress={() => { tap(); router.push({ pathname: '/tools/verses', params: { ref: m.ref } }); }}>
      <Glass accent="rgba(125,249,255,0.35)" style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Label color={CY}>Verse of the day</Label>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: MASTERED }, (_, k) => <View key={k} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: k < level ? CY : 'rgba(125,249,255,0.18)' }} />)}
          </View>
        </View>
        <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 18, lineHeight: 28 }}>“{m.text}”</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.bodyBold, color: CY, fontSize: 14 }}>{m.ref}</Text>
          <Text style={{ fontFamily: F.bodyBold, color: C.ink, fontSize: 13 }}>Practice →</Text>
        </View>
      </Glass>
    </Pressable>
  );
}

function PrayToday() {
  const { state, updateTools } = useStore();
  const AMBER = '#ffb347';
  const [fire, setFire] = useState<Record<string, number>>({});
  // Keep today's names steady while they get checked off.
  const [ids] = useState(() => prayForToday(state).map((p) => p.id));
  const people = ids.map((id) => state.tools.prayers.find((p) => p.id === id)).filter((p) => p && !p.answeredAt);
  const total = activePrayers(state).length;
  const pray = (id: string) => {
    success();
    setFire((f) => ({ ...f, [id]: (f[id] ?? 0) + 1 }));
    updateTools((t) => { const p = t.prayers.find((x) => x.id === id); if (p) { p.prayed += 1; p.lastPrayed = new Date().toISOString(); } });
  };
  return (
    <Glass accent="rgba(255,179,71,0.35)" style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label color={AMBER}>Pray for today</Label>
        <Pressable hitSlop={10} onPress={() => { tap(); router.push('/tools/prayer'); }}>
          <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 13 }}>{total ? `All ${total} →` : ''}</Text>
        </Pressable>
      </View>
      {people.length ? people.map((p) => p && (
        <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: TAG_COLOR[p.tag] }}>
            <Text style={{ fontFamily: F.displayHeavy, color: TAG_COLOR[p.tag], fontSize: 16 }}>{p.name[0]?.toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>{p.name}</Text>
            {p.request ? <Text numberOfLines={1} style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>{p.request}</Text> : null}
          </View>
          <Pressable onPress={() => pray(p.id)} disabled={prayedToday(p)} accessibilityLabel={`I prayed for ${p.name}`}>
            <View style={{ width: 92, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <Burst fire={fire[p.id] ?? 0} color={AMBER} size={90} />
              <View style={{ borderRadius: 999, borderWidth: 1, borderColor: AMBER, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: prayedToday(p) ? AMBER : 'transparent' }}>
                <Text style={{ fontFamily: F.bodyBold, fontSize: 13, color: prayedToday(p) ? C.bg : AMBER }}>{prayedToday(p) ? 'Prayed ✓' : 'Pray 🙏'}</Text>
              </View>
            </View>
          </Pressable>
        </View>
      )) : (
        <Pressable onPress={() => { tap(); router.push('/tools/prayer'); }}>
          <Text style={{ fontFamily: F.body, color: C.ink, fontSize: 15, lineHeight: 22 }}>
            {total ? 'You’ve prayed for everyone on your list today. 🙌' : 'Who needs Jesus in your life? Add their name and pray for them daily. →'}
          </Text>
        </Pressable>
      )}
    </Glass>
  );
}

function ReadToday() {
  const { state, updateTools } = useStore();
  const GREEN = '#7dffa8';
  const [fire, setFire] = useState(0);
  const today = todaysChapters(state);
  const next = nextChapter(state);
  const done = !today.length;
  const pace = state.tools.pace;
  const check = () => {
    success();
    setFire((f) => f + 1);
    updateTools((t) => markRead(t, today.map((c) => c.i)));
  };
  return (
    <Glass accent="rgba(125,255,168,0.35)" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Pressable style={{ flex: 1, gap: 3 }} onPress={() => { tap(); router.push({ pathname: '/tools/read', params: { ch: String(today[0]?.i ?? next.i) } }); }}>
        <Label color={GREEN}>{`Today’s reading · ${pace} a day`}</Label>
        <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 19 }}>{done ? 'Done for today ✓' : rangeRef(today)}</Text>
        <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>{done ? `Next up: ${chapterRef(next)}` : `${PHASES[today[0].phase].title} · tap to read`}</Text>
      </Pressable>
      <Pressable onPress={check} disabled={done} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel="Mark today’s reading done">
        <View style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center' }}>
          <Burst fire={fire} color={GREEN} size={100} />
          <View style={{ width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: GREEN, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? GREEN : 'transparent' }}>
            <Text style={{ fontFamily: F.bodyBold, color: done ? C.bg : GREEN, fontSize: 20 }}>{done ? '✓' : ''}</Text>
          </View>
        </View>
      </Pressable>
    </Glass>
  );
}

function Progress() {
  const { state } = useStore();
  const l = currentLesson(state);
  const stage = STAGE_BY_ID[l.stage];
  const look = STAGE_LOOK[l.stage];
  const done = stage.lessons.filter((id) => isDone(state, id)).length;
  const left = stage.lessons.length - done;
  const pct = done / stage.lessons.length;
  const next = STAGES[STAGES.findIndex((s) => s.id === stage.id) + 1];
  const streak = graceStreak(state);
  const size = 76, r = 31, circ = 2 * Math.PI * r;
  return (
    <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(190,255,150,0.14)" strokeWidth={7} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={look.color} strokeWidth={7} fill="none" strokeLinecap="round"
            strokeDasharray={`${Math.max(0.001, pct) * circ} ${circ}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        </Svg>
        <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17 }}>{Math.round(pct * 100)}%</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Label color={look.color}>{`${stage.land} · ${stage.name}`}</Label>
        <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16, lineHeight: 22 }}>
          {next ? `${left} ${left === 1 ? 'lesson' : 'lessons'} to ${STAGE_BY_ID[next.id].land}` : `${left} ${left === 1 ? 'lesson' : 'lessons'} to the top`}
        </Text>
        <Text style={{ fontFamily: F.bodySemi, color: C.gold, fontSize: 13 }}>🔥 {streak}-day streak</Text>
      </View>
    </Glass>
  );
}

function ShareNudge() {
  const pulse = useLoop(2400);
  return (
    <Pressable onPress={() => { tap(); router.push('/tools/gospel'); }} accessibilityRole="button" accessibilityLabel="Share the gospel">
      <Glass accent="rgba(255,210,122,0.4)" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          <Ripples color={C.gold} size={52} n={2} ms={2600} />
          <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) }] }}>
            <Svg width={22} height={32} viewBox="0 0 44 64"><Path d="M22 4 V60 M6 20 H38" stroke={C.gold} strokeWidth={7} strokeLinecap="round" /></Svg>
          </Animated.View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>Who can you show Jesus to today?</Text>
          <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>Open the gospel walkthrough and hand them your phone.</Text>
        </View>
        <Text style={{ color: C.gold, fontFamily: F.bodyBold, fontSize: 18 }}>→</Text>
      </Glass>
    </Pressable>
  );
}
