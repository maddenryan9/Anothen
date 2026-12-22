import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Logo } from '@/components/logo';
import { Burst, Ripples, Rise } from '@/components/tools-ui';
import { Button, Glass, H1, P, Screen } from '@/components/ui';
import { cleanCode, PRIVATE, SHARED, savePendingInvite, useCircle } from '@/lib/circle';
import { success } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { cloudEnabled } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

// Where an invite link lands: https://…/join/ABCD1234 (or anothen://join/ABCD1234 in the app).
// Someone new sees who invited them and starts the app; the invite waits and opens again
// once they're set up. Someone already set up sees the accept screen.
export default function Join() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = cleanCode(raw ?? '');
  const { state, session } = useStore();
  const c = useCircle();
  const [peek, setPeek] = useState<{ name: string; status: string } | null>(null);
  const [done, setDone] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [fire, setFire] = useState(0);
  const { peek: peekInvite } = c;

  useEffect(() => { peekInvite(code).then(setPeek); }, [code, peekInvite]);

  const ready = state.onboarded && (!cloudEnabled || !!session);
  const name = peek?.name || 'A friend';

  async function accept() {
    setErr(''); setBusy(true);
    try { const n = await c.accept(code); setDone(n); setFire((x) => x + 1); success(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
    setBusy(false);
  }

  async function startNew(signIn = false) {
    await savePendingInvite(code);
    if (signIn) router.replace({ pathname: '/signup', params: { mode: 'signin' } });
    else router.replace(state.onboarded ? '/signup' : state.name ? '/quiz' : '/welcome');
  }

  const home = () => router.replace('/today');

  if (!peek) {
    return <Screen><View style={{ paddingTop: 120, alignItems: 'center' }}><ActivityIndicator color={C.magenta} /></View></Screen>;
  }

  if (peek.status !== 'ok' && !done) {
    const why = peek.status === 'used' ? 'Someone already used this invite.' : peek.status === 'expired' ? 'This invite has expired.' : 'We couldn’t find this invite.';
    return (
      <Screen edges={['top', 'bottom']} glow="rgba(255,43,214,0.12)">
        <View style={{ paddingTop: 80, alignItems: 'center', gap: 16 }}>
          <Logo size={72} />
          <H1 style={{ textAlign: 'center', fontSize: 26 }}>{why}</H1>
          <P muted style={{ textAlign: 'center' }}>{peek.name ? `Ask ${peek.name} to send you a new one.` : 'Ask your friend to send you a new invite.'} Each invite works for one person for 14 days.</P>
          <Button title="Open Anothen" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']} glow="rgba(255,43,214,0.16)" light={1}>
      <Rise style={{ alignItems: 'center', paddingTop: 36 }}>
        <View style={{ width: 170, height: 170, alignItems: 'center', justifyContent: 'center' }}>
          <Ripples color={C.magenta} size={170} />
          <Burst fire={fire} color={C.magenta} size={200} />
          <Pair a={name} b={done ? (state.name || 'You') : '?'} />
        </View>
      </Rise>

      {done ? (
        <Rise style={{ gap: 14, alignItems: 'center', marginTop: 8 }}>
          <H1 style={{ textAlign: 'center', fontSize: 30, lineHeight: 36 }}>You’re growing with {done}</H1>
          <P muted style={{ textAlign: 'center' }}>You’ll see each other’s progress on Today. Send {done} a cheer when they finish a lesson.</P>
          <Button title="Go to Today" onPress={home} style={{ alignSelf: 'stretch', marginTop: 10 }} />
        </Rise>
      ) : (
        <>
          <Rise delay={100} style={{ gap: 10, alignItems: 'center', marginTop: 8 }}>
            <Text style={{ fontFamily: F.bodyBold, color: C.magenta, fontSize: 12, letterSpacing: 1.6 }}>AN INVITATION</Text>
            <H1 style={{ textAlign: 'center', fontSize: 30, lineHeight: 36 }}>{name} wants to grow with you</H1>
            <P muted style={{ textAlign: 'center' }}>
              {ready ? 'Walk the journey together: short lessons, Scripture and prayer, one step a day.'
                : 'Anothen is a clear path to grow in your faith: short lessons, Scripture and prayer, one step a day. Do it together.'}
            </P>
          </Rise>

          <Rise delay={180}>
            <Glass style={{ gap: 10, marginTop: 22 }}>
              <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.4 }}>YOU’LL BOTH SEE</Text>
              {SHARED.map((t) => <Line key={t} mark="✓" color={C.cyan} text={t} />)}
              <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.4, marginTop: 6 }}>ALWAYS PRIVATE</Text>
              {PRIVATE.map((t) => <Line key={t} mark="🔒" color={C.mute} text={t} />)}
            </Glass>
          </Rise>

          {err ? <Text style={{ fontFamily: F.bodySemi, color: C.danger, marginTop: 14 }}>{err}</Text> : null}
          <Rise delay={240} style={{ gap: 10, marginTop: 22 }}>
            {ready ? (
              <>
                <Button kind="magenta" title={`Grow with ${name}`} loading={busy} onPress={accept} />
                <Button kind="ghost" title="Not now" onPress={home} />
              </>
            ) : (
              <>
                <Button kind="magenta" title="Accept and get started" onPress={() => startNew()} />
                {cloudEnabled ? <Button kind="ghost" title="I already have an account" onPress={() => startNew(true)} /> : null}
                <P muted style={{ textAlign: 'center', fontSize: 13 }}>Takes about a minute. Your invite will be waiting when you’re set up.</P>
              </>
            )}
          </Rise>
        </>
      )}
    </Screen>
  );
}

function Pair({ a, b }: { a: string; b: string }) {
  const dot = (t: string, color: string, dashed?: boolean) => (
    <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: color, borderStyle: dashed ? 'dashed' : 'solid', backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', shadowColor: color, shadowOpacity: 0.8, shadowRadius: 14 }}>
      <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 26 }}>{t[0]?.toUpperCase()}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {dot(a, C.magenta)}
      <View style={{ width: 18, height: 2, backgroundColor: C.magenta }} />
      {dot(b, b === '?' ? 'rgba(255,43,214,0.5)' : C.cyan, b === '?')}
    </View>
  );
}

function Line({ mark, color, text }: { mark: string; color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={{ color, fontFamily: F.bodyBold, fontSize: 13, width: 18 }}>{mark}</Text>
      <Text style={{ flex: 1, fontFamily: F.body, color: C.ink, fontSize: 14, lineHeight: 20 }}>{text}</Text>
    </View>
  );
}
