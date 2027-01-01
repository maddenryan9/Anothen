import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';

import { BadgeTile } from '@/components/badge';
import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { LESSONS, LESSON_BY_ID, STAGE_BY_ID, STEPS } from '@/content';
import { FriendAvatar } from '@/components/circle';
import { useChurch } from '@/lib/church';
import { MAX_CIRCLE, useCircle } from '@/lib/circle';
import { BADGES, earnedBadges } from '@/lib/badges';
import { PRIVACY_URL, SUPPORT_URL, openPage } from '@/lib/links';
import { currentLesson, doneCount, isDone, useStore } from '@/lib/store';
import { cloudEnabled } from '@/lib/supabase';
import { C, F, STAGE_LOOK } from '@/lib/theme';

function confirm(msg: string, ok: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(msg)) ok(); return; }
  Alert.alert(msg, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'OK', style: 'destructive', onPress: ok }]);
}

export default function Me() {
  const { state, session, signOut, resetAll, patchProgress } = useStore();
  const circle = useCircle();
  const { church } = useChurch();
  const cur = currentLesson(state);
  const look = STAGE_LOOK[cur.stage];
  const earned = earnedBadges(state);
  const [gridW, setGridW] = useState(0);
  const tileW = gridW ? (gridW - 2 * 12) / 3 : 0;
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

      <View style={{ flexDirection: 'row' }}>
        <Stat n={`${doneCount(state)} of ${LESSONS.length}`} l="lessons complete" />
      </View>

      <Pressable onPress={() => router.push('/circle')} style={{ marginTop: 16 }}>
        <Glass accent="rgba(255,43,214,0.4)" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Eyebrow color={C.magenta}>Growing with</Eyebrow>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>
              {circle.friends.length ? circle.friends.map((f) => f.name).join(', ') : 'Invite someone to grow with you'}
            </Text>
            <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>
              {circle.friends.length ? `${circle.friends.length} of ${MAX_CIRCLE} · they see your progress, never your journal` : 'You’ll see each other’s progress'}
            </Text>
          </View>
          {circle.friends.length ? (
            <View style={{ flexDirection: 'row' }}>
              {circle.friends.slice(0, 3).map((f, i) => <View key={f.linkId} style={{ marginLeft: i ? -12 : 0 }}><FriendAvatar f={f} size={34} /></View>)}
            </View>
          ) : null}
          <Text style={{ color: C.magenta, fontFamily: F.bodyBold }}>→</Text>
        </Glass>
      </Pressable>

      {church ? (
        <Pressable onPress={() => router.push('/church')} style={{ marginTop: 12 }}>
          <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Eyebrow>{church.role === 'pastor' ? 'Your church group' : 'Your church'}</Eyebrow>
              <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>{church.name}</Text>
              {church.role === 'pastor' ? <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>{church.count} joined</Text> : null}
            </View>
            <Text style={{ color: C.cyan, fontFamily: F.bodyBold }}>→</Text>
          </Glass>
        </Pressable>
      ) : cloudEnabled ? <View style={{ alignItems: 'center' }}><TextLink title="Have a church code?" onPress={() => router.push('/church')} /></View> : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 26 }}>
        <Eyebrow>Badges</Eyebrow>
        <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>{earned.length} of {BADGES.length}</Text>
      </View>
      <View onLayout={(e) => setGridW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 18, marginTop: 12 }}>
        {tileW ? BADGES.map((b) => <BadgeTile key={b.lessonId} badge={b} locked={!isDone(state, b.lessonId)} width={tileW} />) : null}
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
          {session ? `Signed in as ${session.user.email}. Progress syncs to your account.` : cloudEnabled ? 'Progress is saved on this device. Create a free account to back it up and grow with friends.' : 'Progress is saved on this device.'}
        </P>
        {!session && cloudEnabled ? (
          <>
            <Button small title="Create a free account" onPress={() => router.push('/signup')} />
            <Button kind="ghost" small title="Sign in" onPress={() => router.push({ pathname: '/signup', params: { mode: 'signin' } })} />
          </>
        ) : null}
        {session ? <Button kind="ghost" small title="Sign out" onPress={async () => { await signOut(); router.replace('/welcome'); }} /> : null}
        {!session ? <Button kind="ghost" small title="Start over" onPress={() => confirm('Erase all progress on this device?', async () => { await resetAll(); router.replace('/welcome'); })} /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22 }}>
          <TextLink title="Support" onPress={() => openPage(SUPPORT_URL)} />
          <TextLink title="Privacy policy" onPress={() => openPage(PRIVACY_URL)} />
          {session ? <TextLink title="Delete account" color={C.danger} onPress={() => router.push('/delete-account')} /> : null}
        </View>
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

function TextLink({ title, onPress, color = C.mute }: { title: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={{ paddingVertical: 12 }}>
      <Text style={{ fontFamily: F.bodySemi, fontSize: 14, color }}>{title}</Text>
    </Pressable>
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
