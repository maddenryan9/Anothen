import { router } from 'expo-router';
import { Alert, Platform, Pressable, Text, View } from 'react-native';

import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { LESSONS, LESSON_BY_ID, STAGE_BY_ID, STEPS } from '@/content';
import { usePartners } from '@/lib/partners';
import { currentLesson, doneCount, graceStreak, isDone, lightLevel, useStore } from '@/lib/store';
import { cloudEnabled } from '@/lib/supabase';
import { C, F, STAGE_LOOK } from '@/lib/theme';

function confirm(msg: string, ok: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(msg)) ok(); return; }
  Alert.alert(msg, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'OK', style: 'destructive', onPress: ok }]);
}

export default function Me() {
  const { state, session, signOut, resetAll, patchProgress } = useStore();
  const partners = usePartners();
  const cur = currentLesson(state);
  const look = STAGE_LOOK[cur.stage];
  const badges = LESSONS.filter((l) => l.badge && isDone(state, l.id));
  const story = Object.entries(state.journal)
    .filter(([, j]) => j.reflection.trim() || j.testimony.trim())
    .sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt));

  return (
    <Screen glow={look.glow}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: look.color, backgroundColor: `rgba(${look.rgb},0.12)`, shadowColor: look.color, shadowOpacity: 0.8, shadowRadius: 14 }}>
          <Text style={{ fontFamily: F.displayHeavy, fontSize: 26, color: C.ink }}>{(state.name || 'F')[0].toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <H1 style={{ fontSize: 26, lineHeight: 30 }}>{state.name || 'Friend'}</H1>
          <Text style={{ fontFamily: F.bodySemi, color: look.color }}>{STAGE_BY_ID[cur.stage].land} · {STAGE_BY_ID[cur.stage].name}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat n={String(doneCount(state))} l="lessons" />
        <Stat n={String(graceStreak(state))} l="day streak" color={C.gold} />
        <Stat n={`${Math.round(lightLevel(state) * 100)}%`} l="light" color={look.color} />
      </View>

      <Pressable onPress={() => router.push('/partner')} style={{ marginTop: 16 }}>
        <Glass accent="rgba(255,43,214,0.4)" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Eyebrow color={C.magenta}>Discipleship partner</Eyebrow>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>
              {partners.partner ? `${partners.partner.otherName} walks with you` : 'Invite someone to walk with you'}
            </Text>
            {partners.disciples.length ? (
              <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>You walk with {partners.disciples.map((d) => d.name).join(', ')}</Text>
            ) : null}
          </View>
          <Text style={{ color: C.magenta, fontFamily: F.bodyBold }}>→</Text>
        </Glass>
      </Pressable>

      <Eyebrow color={C.gold}>{'\n'}Badges</Eyebrow>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {badges.length ? badges.map((l) => (
          <View key={l.id} style={{ borderWidth: 1, borderColor: 'rgba(255,210,122,0.5)', borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,210,122,0.07)' }}>
            <Text style={{ fontFamily: F.bodyBold, color: C.gold }}>{l.badge!.name}</Text>
            <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 12 }}>{l.badge!.ref}</Text>
          </View>
        )) : <P muted style={{ fontSize: 14 }}>Finish lessons to earn badges named after people in the Bible.</P>}
      </View>

      <Eyebrow>{'\n'}My Story</Eyebrow>
      <View style={{ gap: 10, marginTop: 8 }}>
        {story.length ? story.map(([id, j]) => (
          <Glass key={id} style={{ gap: 6 }}>
            <Text style={{ fontFamily: F.display, color: STAGE_LOOK[LESSON_BY_ID[id]?.stage ?? 'rooted'].color }}>{LESSON_BY_ID[id]?.title}</Text>
            {j.reflection ? <P style={{ fontSize: 15 }}>{j.reflection}</P> : null}
            {j.testimony ? <P style={{ fontSize: 15, fontFamily: F.serifItalic }}>{j.testimony}</P> : null}
          </Glass>
        )) : <P muted style={{ fontSize: 14 }}>Your journal entries will collect here as you go.</P>}
      </View>

      <Eyebrow color={C.mute}>{'\n'}Account</Eyebrow>
      <Glass style={{ gap: 10, marginTop: 8 }}>
        <P muted style={{ fontSize: 14 }}>
          {session ? `Signed in as ${session.user.email}. Progress syncs to your account.` : cloudEnabled ? 'Not signed in. Progress is saved on this device.' : 'Progress is saved on this device.'}
        </P>
        {session ? <Button kind="ghost" small title="Sign out" onPress={async () => { await signOut(); router.replace('/welcome'); }} /> : null}
        {!session ? <Button kind="ghost" small title="Start over" onPress={() => confirm('Erase all progress on this device?', async () => { await resetAll(); router.replace('/welcome'); })} /> : null}
      </Glass>

      {!session ? (
        <>
          <Eyebrow color={C.mute}>{'\n'}Preview tools</Eyebrow>
          <Glass style={{ gap: 10, marginTop: 8 }}>
            <P muted style={{ fontSize: 14 }}>For testing: skip ahead through the journey.</P>
            <Button kind="ghost" small title={`Complete “${cur.title}”`} disabled={isDone(state, cur.id)} onPress={() => patchProgress(cur.id, (p) => {
              p.steps = Object.fromEntries(STEPS.map((x) => [x.key, true]));
              p.quiz = Object.fromEntries(cur.quiz.map((_, j) => [String(j), true]));
              p.completedAt = new Date().toISOString();
            })} />
          </Glass>
        </>
      ) : null}
    </Screen>
  );
}

function Stat({ n, l, color = C.ink }: { n: string; l: string; color?: string }) {
  return (
    <Glass style={{ flex: 1, alignItems: 'center', paddingVertical: 14, gap: 2 }}>
      <Text style={{ fontFamily: F.displayHeavy, fontSize: 22, color }}>{n}</Text>
      <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: C.mute }}>{l}</Text>
    </Glass>
  );
}
