import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';

import { EncourageCard } from '@/components/partner-cards';
import { Button, Eyebrow, Field, Glass, H1, H2, P, Screen } from '@/components/ui';
import { usePartners } from '@/lib/partners';
import { C, F } from '@/lib/theme';

const SITE = 'https://anothen.app';

export default function PartnerScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const p = usePartners();
  const [code, setCode] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState((params.code ?? '').toUpperCase());
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function invite() {
    setErr(''); setBusy(true);
    try {
      const c = await p.createInvite();
      setCode(c);
      const text = `Will you be my discipleship partner on Anothen? Open ${SITE}/partner?code=${c} or enter code ${c} under Me → Discipleship partner.`;
      if (Platform.OS === 'web') {
        const nav = globalThis.navigator as Navigator | undefined;
        if (nav?.share) await nav.share({ text }).catch(() => {});
        else if (nav?.clipboard) { await nav.clipboard.writeText(text); setMsg('Invite copied. Paste it in a text to your friend.'); }
      } else {
        await Share.share({ message: text });
      }
    } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
    setBusy(false);
  }

  async function join() {
    setErr(''); setMsg(''); setBusy(true);
    try { const name = await p.acceptInvite(joinCode); setMsg(`You’re now walking with ${name}. You’ll see their progress below.`); setJoinCode(''); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
    setBusy(false);
  }

  async function sendNote() {
    if (!p.partner || !note.trim()) return;
    setErr('');
    try { await p.send(p.partner.otherId, note); setNote(''); setMsg(p.live ? `Sent to ${p.partner.otherName}.` : 'Sample mode: nothing was sent.'); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not send.'); }
  }

  return (
    <Screen edges={['top', 'bottom']} glow="rgba(255,43,214,0.13)">
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/me'))} hitSlop={12} style={{ marginBottom: 8 }}>
        <Text style={{ color: C.mute, fontFamily: F.bodySemi }}>‹ Back</Text>
      </Pressable>
      <Eyebrow color={C.magenta}>Discipleship partner</Eyebrow>
      <H1 style={{ marginTop: 6 }}>Don’t walk alone</H1>
      <P muted style={{ marginTop: 6, marginBottom: 16 }}>
        Pick one friend or mentor to walk with you. They’ll see how far you’ve come and get a nudge to encourage you if you drift.
        They never see your journal or your answers.
      </P>
      {!p.live ? (
        <Glass style={{ marginBottom: 16 }}>
          <P muted style={{ fontSize: 14 }}>Accounts aren’t switched on yet, so this page shows sample people. Invites start working once Supabase is connected.</P>
        </Glass>
      ) : null}
      {msg ? <Text style={{ fontFamily: F.bodySemi, color: C.mint, marginBottom: 12 }}>{msg}</Text> : null}
      {err ? <Text style={{ fontFamily: F.bodySemi, color: C.danger, marginBottom: 12 }}>{err}</Text> : null}

      <H2 style={{ fontSize: 19, marginBottom: 10 }}>Your partner</H2>
      {p.partner ? (
        <Glass accent="rgba(255,43,214,0.4)" style={{ gap: 10 }}>
          <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 18 }}>{p.partner.otherName} walks with you</Text>
          <Field value={note} onChangeText={setNote} placeholder={`Send ${p.partner.otherName} a note`} maxLength={500} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button small kind="magenta" title="Send" disabled={!note.trim()} onPress={sendNote} style={{ flex: 2 }} />
            <Button small kind="ghost" title="End" onPress={() => p.unlink(p.partner!.id)} style={{ flex: 1 }} />
          </View>
        </Glass>
      ) : (
        <Glass style={{ gap: 10 }}>
          <P>Invite a friend, mentor or small group leader. Send them your code and they enter it in their own Anothen app.</P>
          {code ? (
            <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}>
              <Text style={{ fontFamily: F.bodySemi, color: C.mute, fontSize: 13 }}>Your invite code</Text>
              <Text selectable style={{ fontFamily: F.displayHeavy, color: C.cyan, fontSize: 36, letterSpacing: 6 }}>{code}</Text>
              <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 12 }}>Good for 14 days</Text>
            </View>
          ) : null}
          <Button title={code ? 'Share it again' : 'Invite a partner'} onPress={invite} loading={busy} />
        </Glass>
      )}

      {p.inbox.length ? (
        <>
          <H2 style={{ fontSize: 19, marginTop: 24, marginBottom: 10 }}>Notes to you</H2>
          <View style={{ gap: 10 }}>
            {p.inbox.slice(0, 5).map((n) => (
              <Glass key={n.id} style={{ gap: 4 }}>
                <Text style={{ fontFamily: F.bodyBold, color: C.magenta, fontSize: 13 }}>{n.fromName}</Text>
                <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 16, lineHeight: 24 }}>“{n.body}”</Text>
              </Glass>
            ))}
          </View>
        </>
      ) : null}

      <H2 style={{ fontSize: 19, marginTop: 24, marginBottom: 10 }}>People you walk with</H2>
      <View style={{ gap: 12 }}>
        {p.disciples.map((d) => (
          <View key={d.id} style={{ gap: 6 }}>
            <EncourageCard d={d} send={p.send} live={p.live} />
            <Pressable onPress={() => { const l = p.walkingWith.find((x) => x.otherId === d.id); if (l) p.unlink(l.id); }} style={{ alignSelf: 'flex-end' }}>
              <Text style={{ fontFamily: F.bodySemi, color: C.faint, fontSize: 12 }}>Stop walking with {d.name}</Text>
            </Pressable>
          </View>
        ))}
        <Glass style={{ gap: 10 }}>
          <P style={{ fontFamily: F.bodySemi }}>Did someone ask you to walk with them?</P>
          <Field value={joinCode} onChangeText={(t) => setJoinCode(t.toUpperCase())} placeholder="Enter their code" autoCapitalize="characters" maxLength={6} />
          <Button kind="ghost" title="Join as their partner" disabled={joinCode.trim().length < 6} loading={busy} onPress={join} />
        </Glass>
      </View>
    </Screen>
  );
}
