import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { FriendRow } from '@/components/circle';
import { BackRow, Rise } from '@/components/tools-ui';
import { Button, Field, Glass, H1, P, Screen } from '@/components/ui';
import { cleanCode, MAX_CIRCLE, PRIVATE, SHARED, prettyCode, useCircle } from '@/lib/circle';
import { success } from '@/lib/feel';
import { C, F } from '@/lib/theme';

export default function CircleScreen() {
  const c = useCircle();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function invite() {
    if (c.needsAccount) { router.push('/signup'); return; }
    setErr(''); setMsg(''); setBusy(true);
    try { if ((await c.invite()) === 'copied') setMsg('Invite copied. Paste it into a text to your friend.'); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
    setBusy(false);
  }

  return (
    <Screen edges={['top', 'bottom']} glow="rgba(255,43,214,0.13)">
      <BackRow title="Growing with" onBack={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
      <Rise>
        <H1 style={{ marginTop: 4 }}>Who are you growing with?</H1>
        <P muted style={{ marginTop: 8, marginBottom: 18 }}>
          Faith grows best together. Invite up to {MAX_CIRCLE} friends, a mentor or your small group leader. Once they join,
          you’ll see each other’s progress and can cheer each other on.
        </P>
      </Rise>

      {c.needsAccount ? (
        <Glass accent="rgba(255,43,214,0.4)" style={{ marginBottom: 14 }}>
          <P style={{ fontSize: 14 }}>Growing together needs a free account, so your friend can find you. Your progress on this device comes with you.</P>
        </Glass>
      ) : !c.live ? (
        <Glass style={{ marginBottom: 14 }}>
          <P muted style={{ fontSize: 13 }}>Preview: accounts aren’t switched on yet, so invites use a sample code and friends are sample people.</P>
        </Glass>
      ) : null}

      <Rise delay={80}>
        <Button kind="magenta" title={c.full ? `You’re growing with ${MAX_CIRCLE}` : c.needsAccount ? 'Create an account to invite' : 'Invite someone'} disabled={c.full} loading={busy} onPress={invite} />
        {msg ? <Text style={{ fontFamily: F.bodySemi, color: C.mint, marginTop: 10 }}>{msg}</Text> : null}
        {err ? <Text style={{ fontFamily: F.bodySemi, color: C.danger, marginTop: 10 }}>{err}</Text> : null}
      </Rise>

      {c.friends.length ? (
        <Rise delay={140}>
          <Section>{`Your people · ${c.friends.length} of ${MAX_CIRCLE}`}</Section>
          <Glass style={{ gap: 16 }}>{c.friends.map((f) => <FriendRow key={f.linkId} f={f} />)}</Glass>
        </Rise>
      ) : null}

      {c.invites.length ? (
        <Rise delay={180}>
          <Section>Waiting to join</Section>
          <View style={{ gap: 10 }}>
            {c.invites.map((i) => (
              <Glass key={i.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text selectable style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 18, letterSpacing: 2 }}>{prettyCode(i.code)}</Text>
                  <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 12 }}>One person can use this. Good for 14 days.</Text>
                </View>
                {!c.live ? <Pressable onPress={() => { success(); c.previewAccepted(); }} hitSlop={8}><Text style={{ fontFamily: F.bodyBold, color: C.magenta, fontSize: 13 }}>Preview: joined</Text></Pressable> : null}
                <Pressable onPress={() => c.cancelInvite(i.code)} hitSlop={8}><Text style={{ fontFamily: F.bodySemi, color: C.faint, fontSize: 13 }}>Cancel</Text></Pressable>
              </Glass>
            ))}
          </View>
        </Rise>
      ) : null}

      <Rise delay={220}>
        <Section>What you’ll both see</Section>
        <Glass style={{ gap: 14 }}>
          <List items={SHARED} mark="✓" color={C.cyan} />
          <View style={{ height: 1, backgroundColor: C.line }} />
          <Text style={{ fontFamily: F.bodyBold, color: C.mute, fontSize: 12, letterSpacing: 1.4 }}>ALWAYS PRIVATE</Text>
          <List items={PRIVATE} mark="🔒" color={C.mute} />
          <P muted style={{ fontSize: 13 }}>Either of you can stop growing together at any time. The other person isn’t notified; you just leave each other’s list.</P>
        </Glass>
      </Rise>

      <Rise delay={260}>
        <Section>Got an invite code?</Section>
        <Glass style={{ gap: 10 }}>
          <Field value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="ABCD-1234" autoCapitalize="characters" autoCorrect={false} maxLength={9} />
          <Button kind="ghost" small title="Open invite" disabled={cleanCode(code).length < 6}
            onPress={() => router.push({ pathname: '/join/[code]', params: { code: cleanCode(code) } })} />
        </Glass>
      </Rise>
    </Screen>
  );
}

function Section({ children }: { children: string }) {
  return <Text style={{ fontFamily: F.bodyBold, color: C.magenta, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', marginTop: 26, marginBottom: 10 }}>{children}</Text>;
}

function List({ items, mark, color }: { items: string[]; mark: string; color: string }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((t) => (
        <View key={t} style={{ flexDirection: 'row', gap: 10 }}>
          <Text style={{ color, fontFamily: F.bodyBold, fontSize: 13, width: 18 }}>{mark}</Text>
          <Text style={{ flex: 1, fontFamily: F.body, color: C.ink, fontSize: 14, lineHeight: 20 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
