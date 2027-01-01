import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';

import { canSaveQR, QR, saveQR } from '@/components/qr';
import { BackRow } from '@/components/tools-ui';
import { Button, Eyebrow, Field, Glass, H1, P, Screen } from '@/components/ui';
import { churchLink, churchMembers, shareChurch, useChurch, type Church, type Member } from '@/lib/church';
import { cleanCode, prettyCode } from '@/lib/circle';
import { C, F } from '@/lib/theme';

function confirm(title: string, msg: string, yes: string, ok: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n\n${msg}`)) ok(); return; }
  Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: yes, style: 'destructive', onPress: ok }]);
}
const say = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
const Err = ({ children }: { children: string }) => (children ? <Text style={{ fontFamily: F.bodySemi, color: C.danger, marginTop: 12 }}>{children}</Text> : null);

// The pastor's page, the member's page, or a place to type a church code.
export default function ChurchScreen() {
  const c = useChurch();
  const { load } = c;
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen edges={['top', 'bottom']}>
      <BackRow title="Your church" onBack={() => (router.canGoBack() ? router.back() : router.replace('/me'))} />
      {!c.loaded ? <ActivityIndicator color={C.cyan} style={{ marginTop: 80 }} />
        : c.church?.role === 'pastor' ? <Pastor church={c.church} removeMember={c.removeMember} />
          : c.church ? <MemberView church={c.church} leave={c.leave} />
            : c.failed ? (
              <View style={{ gap: 14, marginTop: 20 }}>
                <P>We couldn’t load your church. Check your connection and try again.</P>
                <Button kind="ghost" title="Try again" onPress={load} />
              </View>
            ) : <EnterCode />}
    </Screen>
  );
}

function Pastor({ church, removeMember }: { church: Extract<Church, { role: 'pastor' }>; removeMember: (id: string) => Promise<void> }) {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const link = churchLink(church.code);

  const refresh = useCallback(() => { churchMembers().then((m) => { setMembers(m); setErr(''); }).catch((e) => setErr(say(e))); }, []);
  useFocusEffect(refresh);

  async function share() {
    setMsg('');
    const r = await shareChurch(church.name, church.code);
    if (r !== 'shared') setMsg(r === 'copied' ? 'Copied. Paste it into a text or email.' : 'We couldn’t copy it. Select the link above instead.');
  }
  const remove = (m: Member) => confirm(`Remove ${m.name}?`, 'They keep their account and progress. They can join again with your link.', 'Remove',
    () => { removeMember(m.id).then(refresh).catch((e) => setErr(say(e))); });

  const count = members?.length ?? church.count;
  return (
    <>
      <H1 style={{ marginTop: 4 }}>{church.name}</H1>
      <P muted style={{ marginTop: 8, marginBottom: 18 }}>Show this code on a Sunday or text the link. Anyone who opens it can choose to join.</P>
      <Glass style={{ alignItems: 'center', gap: 14 }}>
        <QR text={link} label={`QR code to join ${church.name}`} />
        <Text selectable style={{ fontFamily: F.bodySemi, color: C.cyan, fontSize: 14, textAlign: 'center' }}>{link.replace('https://', '')}</Text>
        <Text selectable style={{ fontFamily: F.body, color: C.mute, fontSize: 14 }}>Code: {prettyCode(church.code)}</Text>
        <Button title="Share the link" onPress={share} style={{ alignSelf: 'stretch' }} />
        {canSaveQR ? <Button kind="ghost" title="Save the QR code as a picture" onPress={() => saveQR(link, 'anothen-church-qr.png')} style={{ alignSelf: 'stretch' }} /> : null}
        {msg ? <Text style={{ fontFamily: F.bodySemi, color: C.mint }}>{msg}</Text> : null}
      </Glass>

      <View style={{ marginTop: 26, marginBottom: 10 }}><Eyebrow>{`${count} joined`}</Eyebrow></View>
      {members?.length ? (
        <Glass style={{ paddingVertical: 6 }}>
          {members.map((m, i) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: C.line }}>
              <Text style={{ flex: 1, fontFamily: F.bodySemi, color: C.ink, fontSize: 16, paddingVertical: 12 }}>{m.name}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`} onPress={() => remove(m)} hitSlop={8} style={{ paddingVertical: 12 }}>
                <Text style={{ fontFamily: F.bodySemi, color: C.faint, fontSize: 13 }}>Remove</Text>
              </Pressable>
            </View>
          ))}
        </Glass>
      ) : members ? <P muted>No one yet. Names appear here as people join.</P> : err ? null : <ActivityIndicator color={C.cyan} />}
      <Err>{err}</Err>
      <P muted style={{ fontSize: 13, marginTop: 14 }}>You see names only. Lessons, progress, journals and email addresses are never shown here.</P>
    </>
  );
}

function MemberView({ church, leave }: { church: Extract<Church, { role: 'member' }>; leave: () => Promise<void> }) {
  const [err, setErr] = useState('');
  const who = church.pastor || 'The pastor';
  return (
    <>
      <H1 style={{ marginTop: 4, marginBottom: 18 }}>{church.name}</H1>
      <Glass style={{ gap: 10 }}>
        <P>You’re in this group as <Text style={{ fontFamily: F.bodyBold, color: C.ink }}>{church.myName}</Text>.</P>
        <P muted style={{ fontSize: 14 }}>The group shows {who === 'The pastor' ? 'the pastor' : who} that name and nothing else. Your lessons, progress, journal and prayers aren’t shared with it.</P>
      </Glass>
      <Button kind="ghost" title="Leave this group" style={{ marginTop: 18 }}
        onPress={() => confirm(`Leave ${church.name}?`, `${who} will no longer see your name. Your account and progress stay.`, 'Leave', () => { leave().catch((e) => setErr(say(e))); })} />
      <Err>{err}</Err>
    </>
  );
}

function EnterCode() {
  const [code, setCode] = useState('');
  return (
    <>
      <H1 style={{ marginTop: 4 }}>Join your church</H1>
      <P muted style={{ marginTop: 8, marginBottom: 18 }}>Scan the QR code your pastor shares, or type the code here.</P>
      <Glass style={{ gap: 12 }}>
        <Field label="Church code" value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="ABCD-1234" autoCapitalize="characters" autoCorrect={false} maxLength={9} />
        <Button title="Continue" disabled={cleanCode(code).length < 8} onPress={() => router.push({ pathname: '/church/[code]', params: { code: cleanCode(code) } })} />
      </Glass>
    </>
  );
}
