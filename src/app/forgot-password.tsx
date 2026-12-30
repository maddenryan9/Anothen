import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Eyebrow, Field, Glass, H2, P, Screen } from '@/components/ui';
import { SUPPORT_EMAIL } from '@/lib/links';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

const RESEND_AFTER = 60; // Supabase allows one reset email a minute per address

// Reset by a code typed in the app instead of a link, so it works the same on iPhone, Android
// and web, and an email scanner opening links can't use it up. The email's text is in
// supabase/templates/recovery.html.
export default function ForgotPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [stage, setStage] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [verified, setVerified] = useState(false); // the code was accepted; only the password is left
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    setErr('');
    if (!supabase || !email.includes('@')) return setErr('Enter the email you signed up with.');
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setBusy(false);
    if (error) return setErr(error.status === 429 ? 'Please wait a minute, then ask for another code.' : `We couldn’t send the code. Try again, or email ${SUPPORT_EMAIL}.`);
    setStage('code'); setCode(''); setWait(RESEND_AFTER);
  }

  async function save() {
    setErr('');
    if (!supabase) return;
    if (!verified && code.length < 6) return setErr('Enter the code from your email.');
    if (password.length < 8) return setErr('Use a password of at least 8 characters.');
    setBusy(true);
    try {
      if (!verified) {
        const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: 'recovery' });
        if (error) return setErr(error.status && error.status < 500 ? 'That code didn’t work. Check it, or send a new one.' : 'We couldn’t reach the server. Check your connection and try again.');
        setVerified(true);
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return setErr(error.code === 'same_password' ? 'That’s already your password. Choose a new one, or go back and sign in.' : error.message);
      // Anyone still signed in elsewhere with the old password is signed out.
      await supabase.auth.signOut({ scope: 'others' }).catch(() => {});
      setStage('done');
    } finally { setBusy(false); }
  }

  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/signup', params: { mode: 'signin' } }));

  return (
    <Screen edges={['top', 'bottom']}>
      <Glass style={{ marginTop: 40, gap: 16 }}>
        {stage === 'done' ? (
          <>
            <H2>Your new password is set</H2>
            <P>You’re signed in. Let’s pick up where you left off.</P>
            <Button title="Continue" onPress={() => router.replace('/')} />
          </>
        ) : (
          <>
            <Eyebrow>Forgot password</Eyebrow>
            <H2>{stage === 'email' ? 'Let’s get you back in' : verified ? 'Choose a new password' : 'Check your email'}</H2>
            <P muted style={{ fontSize: 14 }}>
              {stage === 'email' ? 'We’ll email you a code to set a new password.'
                : verified ? 'Your code worked.'
                  : `If ${email.trim()} has an account, a code is on its way. It can take a minute, and may land in spam.`}
            </P>
            {stage === 'email' ? (
              <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" onSubmitEditing={send} />
            ) : (
              <>
                {verified ? null : <Field label="Code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 10))} placeholder="Code from the email" keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" />}
                <Field label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry autoComplete="new-password" onSubmitEditing={save} />
              </>
            )}
            {err ? <Text style={{ color: C.danger, fontFamily: F.bodySemi }}>{err}</Text> : null}
            <Button title={stage === 'email' ? 'Email me a code' : 'Save new password'} onPress={stage === 'email' ? send : save} loading={busy} />
            <View style={{ alignItems: 'center', gap: 10 }}>
              {stage === 'code' && !verified ? <Button kind="ghost" small title={wait ? `Send a new code in ${wait}s` : 'Send a new code'} disabled={!!wait || busy} onPress={send} /> : null}
              {verified ? null : <Button kind="ghost" small title="Back to sign in" onPress={back} />}
            </View>
          </>
        )}
      </Glass>
    </Screen>
  );
}
