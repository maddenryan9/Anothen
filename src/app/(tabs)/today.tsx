import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { GrowingWithCard } from '@/components/circle';
import { Logo } from '@/components/logo';
import { StepRing } from '@/components/step-ring';
import { StreakChip } from '@/components/streak';
import { TodayCards } from '@/components/today-cards';
import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { STAGE_BY_ID, STEPS } from '@/content';
import { ABOUT } from '@/content/about';
import { minutesLeft } from '@/content/lesson-time';
import { takePendingInvite } from '@/lib/circle';
import { pendingChurch } from '@/lib/church';
import { currentLesson, isDone, lightLevel, nextStep, stepsDone, useStore } from '@/lib/store';
import { C, F, STAGE_LOOK, TAGLINE } from '@/lib/theme';

function greet() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Today() {
  const { state, session, progressOf } = useStore();
  const l = currentLesson(state);
  const stage = STAGE_BY_ID[l.stage];
  const look = STAGE_LOOK[l.stage];
  const p = progressOf(l.id);
  const nStep = nextStep(state, l);
  const stepIdx = STEPS.findIndex((x) => x.key === nStep);
  const allDone = isDone(state, l.id);
  const count = stepsDone(state, l.id);
  const mins = allDone ? 0 : minutesLeft(l, p.steps);

  // An invite link opened before the app was set up waits until now.
  useEffect(() => {
    takePendingInvite().then((code) => { if (code) router.push({ pathname: '/join/[code]', params: { code } }); });
  }, []);
  // So does a church link, until there's an account to join with.
  const signedIn = !!session;
  useEffect(() => {
    if (signedIn) pendingChurch().then((p) => { if (p) router.push({ pathname: '/church/[code]', params: { code: p.code } }); });
  }, [signedIn]);

  return (
    <Screen glow={look.glow} glow2={`rgba(${look.rgb},0.06)`} light={lightLevel(state)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={34} />
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 20, letterSpacing: 1 }}>ANOTHEN</Text>
        </View>
        <StreakChip />
      </View>

      <Eyebrow color={look.color}>{greet()}{state.name ? `, ${state.name}` : ''}</Eyebrow>
      <Text style={{ fontFamily: F.serifItalic, color: C.mute, fontSize: 16, lineHeight: 24, marginTop: 6 }}>{TAGLINE}</Text>
      <H1 style={{ marginTop: 18, marginBottom: 14 }}>Today’s step</H1>

      <Pressable onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id, step: nStep } })}>
        <Glass accent={`rgba(${look.rgb},0.45)`} style={{ padding: 0, overflow: 'hidden' }}>
          <LinearGradient colors={[`rgba(${look.rgb},0.22)`, 'rgba(0,0,0,0)']} style={{ padding: 20, gap: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, gap: 4, paddingRight: 12 }}>
                <Text style={{ fontFamily: F.bodyBold, color: look.color, fontSize: 12, letterSpacing: 1.4 }}>
                  {stage.land.toUpperCase()} · LESSON {l.num}{l.milestone ? ' · MILESTONE' : l.finale ? ' · STAGE FINALE' : ''}
                </Text>
                <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 30, lineHeight: 36 }}>{l.title}</Text>
              </View>
              <StepRing done={p.steps} color={look.color} size={72} />
            </View>
            <View style={{ gap: 8 }}>
              <P style={{ fontSize: 16 }}>{ABOUT[l.id] ?? l.bigIdea}</P>
              {mins ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Clock color={look.color} />
                  <Text style={{ fontFamily: F.bodyBold, color: look.color, fontSize: 14 }}>About {mins} min{count ? ' left' : ''}</Text>
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {STEPS.map((x) => (
                <View key={x.key} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: p.steps[x.key] ? look.color : 'rgba(190,255,150,0.14)' }} />
              ))}
            </View>
            <Text style={{ fontFamily: F.bodySemi, color: C.mute }}>
              {allDone ? 'Lesson complete' : count === STEPS.length ? 'Ready to complete' : `Step ${stepIdx + 1} of ${STEPS.length} · ${STEPS[stepIdx].label}`}
            </Text>
            <Button title={count === 0 ? 'Start' : 'Continue'} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id, step: nStep } })} />
          </LinearGradient>
        </Glass>
      </Pressable>

      <View style={{ marginTop: 14, gap: 12 }}>
        <GrowingWithCard />
        <TodayCards />
      </View>
    </Screen>
  );
}

function Clock({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={8} cy={8} r={6.6} />
      <Path d="M8 4.4V8l2.4 1.6" />
    </Svg>
  );
}
