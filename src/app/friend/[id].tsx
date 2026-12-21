import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';

import { FriendAvatar, activeLabel, stageName, whereLabel } from '@/components/circle';
import { BackRow, Bar, Burst, Rise } from '@/components/tools-ui';
import { Glass, H1, P, Screen } from '@/components/ui';
import { LESSONS, STEPS } from '@/content';
import { CHEERS, useCircle } from '@/lib/circle';
import { success, tap } from '@/lib/feel';
import { C, F, STAGE_LOOK } from '@/lib/theme';

function confirm(msg: string, ok: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(msg)) ok(); return; }
  Alert.alert(msg, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Stop', style: 'destructive', onPress: ok }]);
}

export default function FriendScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useCircle();
  const f = c.friends.find((x) => x.id === id);
  const [sent, setSent] = useState('');
  const [err, setErr] = useState('');
  const [fire, setFire] = useState(0);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/today'));

  if (!f) {
    return (
      <Screen>
        <BackRow title="Growing with" onBack={back} />
        <P muted style={{ marginTop: 20 }}>{c.loaded ? 'You’re not growing with this person any more.' : 'Loading…'}</P>
      </Screen>
    );
  }

  const look = f.current ? STAGE_LOOK[f.current.stage] : { color: C.gold, rgb: '255,210,122', glow: 'rgba(255,210,122,0.14)' };
  const since = new Date(f.since).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

  async function cheer(body: string) {
    setErr(''); tap();
    try {
      await c.cheer(f!, body);
      setSent(c.live ? `Sent. ${f!.name} will see it on Today.` : `Preview: this would go to ${f!.name}.`);
      setFire((x) => x + 1); success();
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not send.'); }
  }

  return (
    <Screen edges={['top', 'bottom']} glow={look.glow}>
      <BackRow title="Growing with" onBack={back} />
      <Rise style={{ alignItems: 'center', gap: 8, marginTop: 8 }}>
        <FriendAvatar f={f} size={96} />
        <H1 style={{ textAlign: 'center', fontSize: 30 }}>{f.name}</H1>
        <Text style={{ fontFamily: F.bodySemi, color: look.color }}>{stageName(f)}</Text>
        <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>{activeLabel(f.lastActive)}</Text>
      </Rise>

      <Rise delay={100}>
        <Glass accent={`rgba(${look.rgb},0.4)`} style={{ gap: 12, marginTop: 22 }}>
          <Text style={{ fontFamily: F.bodyBold, color: look.color, fontSize: 12, letterSpacing: 1.4 }}>NOW ON</Text>
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 22 }}>{whereLabel(f)}</Text>
          {f.current ? (
            <>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {STEPS.map((s, i) => <View key={s.key} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < f.stepsDone ? look.color : 'rgba(190,255,150,0.14)' }} />)}
              </View>
              <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>{f.stepsDone} of {STEPS.length} steps done</Text>
            </>
          ) : null}
        </Glass>
      </Rise>

      <Rise delay={160}>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Stat n={String(f.streak)} l="day streak" color={f.streak ? C.cyan : C.mute} />
          <Stat n={`${f.lessonsDone}/${LESSONS.length}`} l="lessons" />
        </View>
        <View style={{ marginTop: 12 }}><Bar value={f.lessonsDone / LESSONS.length} color={look.color} /></View>
      </Rise>

      <Rise delay={220}>
        <Text style={{ fontFamily: F.bodyBold, color: C.magenta, fontSize: 12, letterSpacing: 1.6, marginTop: 26, marginBottom: 10 }}>SEND A CHEER</Text>
        <View style={{ alignItems: 'center' }}><Burst fire={fire} color={C.magenta} size={180} /></View>
        {sent ? (
          <Glass accent="rgba(255,43,214,0.4)"><Text style={{ fontFamily: F.bodySemi, color: C.mint }}>{sent}</Text></Glass>
        ) : (
          <View style={{ gap: 8 }}>
            {CHEERS.map((t) => (
              <Pressable key={t} onPress={() => cheer(t)} accessibilityRole="button"
                style={({ pressed }) => ({ borderWidth: 1, borderColor: 'rgba(255,43,214,0.35)', borderRadius: 16, padding: 14, backgroundColor: pressed ? 'rgba(255,43,214,0.16)' : C.glass })}>
                <Text style={{ fontFamily: F.bodySemi, color: C.ink, fontSize: 15 }}>{t}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {err ? <Text style={{ fontFamily: F.bodySemi, color: C.danger, marginTop: 8 }}>{err}</Text> : null}
      </Rise>

      <Rise delay={260} style={{ alignItems: 'center', gap: 14, marginTop: 30 }}>
        <Text style={{ fontFamily: F.body, color: C.faint, fontSize: 12, textAlign: 'center' }}>
          Growing together since {since}. You only see each other’s progress, never journals or prayers.
        </Text>
        <Pressable hitSlop={10} onPress={() => confirm(`Stop growing with ${f.name}? You’ll leave each other’s lists. They won’t be notified.`, async () => { await c.remove(f); back(); })}>
          <Text style={{ fontFamily: F.bodySemi, color: C.faint, fontSize: 13 }}>Stop growing with {f.name}</Text>
        </Pressable>
      </Rise>
    </Screen>
  );
}

function Stat({ n, l, color = C.ink }: { n: string; l: string; color?: string }) {
  return (
    <Glass style={{ flex: 1, alignItems: 'center', paddingVertical: 14, gap: 2 }}>
      <Text style={{ fontFamily: F.displayHeavy, color, fontSize: 24 }}>{n}</Text>
      <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 12 }}>{l}</Text>
    </Glass>
  );
}
