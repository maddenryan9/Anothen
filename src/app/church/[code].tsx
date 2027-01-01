import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Logo } from '@/components/logo';
import { Button, Eyebrow, Field, Glass, H1, P, Screen } from '@/components/ui';
import { clearPendingChurch, PASTOR_NEVER_SEES, PASTOR_SEES, peekChurch, pendingChurch, savePendingChurch, useChurch } from '@/lib/church';
import { cleanCode } from '@/lib/circle';
import { success } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

const say = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');

// Where a church's link or QR code lands. Someone new says yes here first, makes an account,
// and the join finishes by itself when they come back.
export default function JoinChurch() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = cleanCode(raw ?? '');
  const { state, session } = useStore();
  const { church, loaded, join } = useChurch();
  const ready = state.onboarded && !!session;

  const [peek, setPeek] = useState<{ name: string; pastor: string } | 'missing' | null>(null);
  const [typed, setTyped] = useState<string | null>(null); // null until they edit it
  const name = typed ?? state.name;
  const [done, setDone] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const look = useCallback(() => {
    peekChurch(code).then((r) => { setErr(''); setPeek(r ? { name: r.church_name, pastor: r.pastor_name } : 'missing'); }).catch((e) => setErr(say(e)));
  }, [code]);
  useEffect(look, [look]);

  const finish = useCallback(async (as: string) => {
    setErr(''); setBusy(true);
    try { setDone(await join(code, as)); success(); } catch (e) { setErr(say(e)); }
    setBusy(false);
  }, [code, join]);

  // They tapped Join before signing up: finish it now, once.
  const resumed = useRef(false);
  useEffect(() => {
    if (!ready || resumed.current) return;
    resumed.current = true;
    pendingChurch().then(async (p) => {
      await clearPendingChurch();
      if (p?.code === code) { setTyped(p.name); finish(p.name); }
    });
  }, [ready, code, finish]);

  async function start(signIn = false) {
    await savePendingChurch(code, name.trim());
    if (session) router.replace('/');            // has an account, still has the starting questions to answer
    else router.replace({ pathname: '/signup', params: signIn ? { mode: 'signin' } : {} });
  }

  const home = () => router.replace('/today');
  const pastor = (peek && peek !== 'missing' && peek.pastor) || 'the pastor';

  if (done) {
    return (
      <Screen edges={['top', 'bottom']}>
        <View style={{ paddingTop: 80, alignItems: 'center', gap: 16 }}>
          <Logo size={84} />
          <H1 style={{ textAlign: 'center' }}>You’re in {done}</H1>
          <P muted style={{ textAlign: 'center' }}>This group shows {pastor} your name and nothing else. You can leave any time from Me.</P>
          <Button title="Go to Today" onPress={home} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        </View>
      </Screen>
    );
  }

  if (!peek || (ready && !loaded)) {
    return (
      <Screen edges={['top', 'bottom']}>
        <View style={{ paddingTop: 120, gap: 16 }}>
          {err ? <><P style={{ textAlign: 'center' }}>{err}</P><Button kind="ghost" title="Try again" onPress={look} /></> : <ActivityIndicator color={C.cyan} />}
        </View>
      </Screen>
    );
  }

  const already = peek === 'missing' ? null : church;
  if (peek === 'missing' || already) {
    return (
      <Screen edges={['top', 'bottom']}>
        <View style={{ paddingTop: 80, alignItems: 'center', gap: 16 }}>
          <Logo size={72} />
          <H1 style={{ textAlign: 'center', fontSize: 26 }}>
            {already ? (already.role === 'pastor' ? `You lead ${already.name}` : `You’re already in ${already.name}`) : 'We couldn’t find this church'}
          </H1>
          <P muted style={{ textAlign: 'center' }}>
            {!already ? 'Check the code, or ask your pastor for the link again.'
              : already.role === 'pastor' ? 'This is what people see when they open a church link. You don’t need to join.'
                : 'You can be in one church group at a time.'}
          </P>
          <Button title={already ? 'See your church' : 'Open Anothen'} onPress={() => router.replace(already ? '/church' : '/')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        </View>
      </Screen>
    );
  }

  const noName = !name.trim();
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', gap: 12, paddingTop: 30, marginBottom: 22 }}>
        <Logo size={72} />
        <Eyebrow>Your church on Anothen</Eyebrow>
        <H1 style={{ textAlign: 'center' }}>Join {peek.name}</H1>
        <P muted style={{ textAlign: 'center' }}>Grow in your faith with short lessons, Scripture and prayer, one step a day.</P>
      </View>

      <Glass style={{ gap: 12 }}>
        <Field label="Your name, as your church knows you" value={name} onChangeText={setTyped} placeholder="First and last name" autoComplete="name" maxLength={60} />
        <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.4, marginTop: 4 }}>{pastor.toUpperCase()} WILL SEE</Text>
        {PASTOR_SEES.map((t) => <Line key={t} mark="✓" color={C.cyan} text={t} />)}
        <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.4, marginTop: 4 }}>NOT SHARED WITH YOUR CHURCH</Text>
        {PASTOR_NEVER_SEES.map((t) => <Line key={t} mark="🔒" color={C.mute} text={t} />)}
      </Glass>

      {err ? <Text style={{ fontFamily: F.bodySemi, color: C.danger, marginTop: 14 }}>{err}</Text> : null}
      <View style={{ gap: 10, marginTop: 20 }}>
        <Button title={ready ? `Join ${peek.name}` : 'Join and get started'} disabled={noName} loading={busy} onPress={() => (ready ? finish(name) : start())} />
        {ready ? <Button kind="ghost" title="Not now" onPress={home} />
          : session ? null : <Button kind="ghost" title="I already have an account" disabled={noName} onPress={() => start(true)} />}
        {ready ? null : <P muted style={{ textAlign: 'center', fontSize: 13 }}>Next you’ll set up your free account, which takes about a minute.</P>}
      </View>
    </Screen>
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
