import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { GrowingWithCard } from '@/components/circle';
import { Logo } from '@/components/logo';
import { StepRing } from '@/components/step-ring';
import { StreakChip } from '@/components/streak';
import { TodayCards } from '@/components/today-cards';
import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { STAGE_BY_ID, STEPS } from '@/content';
import { takePendingInvite } from '@/lib/circle';
import { currentLesson, isDone, lightLevel, nextStep, stepsDone, useStore } from '@/lib/store';
import { C, F, STAGE_LOOK, TAGLINE } from '@/lib/theme';

function greet() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Today() {
  const { state, progressOf } = useStore();
  const l = currentLesson(state);
  const stage = STAGE_BY_ID[l.stage];
  const look = STAGE_LOOK[l.stage];
  const p = progressOf(l.id);
  const nStep = nextStep(state, l);
  const stepIdx = STEPS.findIndex((x) => x.key === nStep);
  const allDone = isDone(state, l.id);
  const count = stepsDone(state, l.id);
  const light = lightLevel(state);

  // An invite link opened before the app was set up waits until now.
  useEffect(() => {
    takePendingInvite().then((code) => { if (code) router.push({ pathname: '/join/[code]', params: { code } }); });
  }, []);

  return (
    <Screen glow={look.glow} glow2={`rgba(${look.rgb},0.06)`} light={light}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={34} />
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 20, letterSpacing: 1 }}>ANOTHEN</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <StreakChip />
          <Stat label="✦" value={`${Math.round(light * 100)}%`} color={look.color} />
        </View>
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
                <P muted style={{ fontSize: 15 }}>{l.bigIdea}</P>
              </View>
              <StepRing done={p.steps} color={look.color} size={72} />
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

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: C.line, backgroundColor: C.glass, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 11 }}>
      <Text style={{ color, fontSize: 13 }}>{label}</Text>
      <Text style={{ fontFamily: F.bodyBold, color: C.ink, fontSize: 13 }}>{value}</Text>
    </View>
  );
}
