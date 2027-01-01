import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { BackRow } from '@/components/tools-ui';
import { Button, Check, Glass, H1, P, Screen } from '@/components/ui';
import { SUPPORT_EMAIL } from '@/lib/links';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

const GONE = [
  'Your name, email and sign-in',
  'Your lesson progress, badges and streak',
  'Your journal and My Story',
  'Your prayer list and everything else saved on this device',
  'Your connections and the cheers you’ve sent and received',
  'Your place in your church’s group',
];

const back = () => (router.canGoBack() ? router.back() : router.replace('/me'));

// Also the web page people can use to delete an account without the phone app.
export default function DeleteAccount() {
  const { session, deleteAccount } = useStore();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);

  async function go() {
    setBusy(true); setFailed(false);
    try { await deleteAccount(); setDone(true); } catch { setFailed(true); }
    setBusy(false);
  }

  if (done) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Glass style={{ marginTop: 60, gap: 14 }}>
          <H1 style={{ fontSize: 26, lineHeight: 32 }}>Your account is deleted</H1>
          <P>Everything saved with it is gone. Thank you for walking with us. You’re welcome back any time.</P>
          <Button title="Done" onPress={() => router.replace('/welcome')} />
        </Glass>
      </Screen>
    );
  }

  if (!session) {
    return (
      <Screen edges={['top', 'bottom']}>
        <BackRow onBack={back} />
        <H1 style={{ marginBottom: 10 }}>Delete your account</H1>
        <P style={{ marginBottom: 18 }}>Sign in first, so we know which account to delete.</P>
        <Button title="Sign in" onPress={() => router.push({ pathname: '/signup', params: { mode: 'signin', next: 'delete-account' } })} />
        <P muted style={{ marginTop: 18, fontSize: 14 }}>Can’t sign in? Email {SUPPORT_EMAIL} from the address on your account and we’ll delete it for you.</P>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackRow onBack={back} />
      <H1 style={{ marginBottom: 6 }}>Delete your account</H1>
      <P muted style={{ marginBottom: 18 }}>Signed in as {session.user.email}</P>
      <Glass style={{ gap: 10 }}>
        <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17 }}>This deletes, right away and for good:</Text>
        {GONE.map((g) => (
          <View key={g} style={{ flexDirection: 'row', gap: 10 }}>
            <Text style={{ color: C.danger, fontFamily: F.bodyBold, fontSize: 16, lineHeight: 24 }}>×</Text>
            <P style={{ flex: 1 }}>{g}</P>
          </View>
        ))}
      </Glass>
      <View style={{ marginVertical: 14 }}>
        <Check label="I understand this can’t be undone" on={sure} onPress={() => setSure(!sure)} color={C.danger} />
      </View>
      {failed ? <P style={{ color: C.danger, marginBottom: 14 }}>That didn’t go through, so your account is still here. Check your connection and try again, or email {SUPPORT_EMAIL}.</P> : null}
      <View style={{ gap: 12 }}>
        <Button kind="danger" title="Delete my account" disabled={!sure} loading={busy} onPress={go} />
        <Button kind="ghost" title="Keep my account" disabled={busy} onPress={back} />
      </View>
    </Screen>
  );
}
