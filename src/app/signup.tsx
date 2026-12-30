import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Eyebrow, Field, Glass, H2, P, Screen } from '@/components/ui';
import { PRIVACY_URL, openPage } from '@/lib/links';
import { useStore } from '@/lib/store';
import { appUrl, supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

export default function Signup() {
  const params = useLocalSearchParams<{ mode?: string; next?: string }>();
  const [mode, setMode] = useState<'signup' | 'signin'>(params.mode === 'signin' ? 'signin' : 'signup');
  const { state, update } = useStore();
  // Someone already using the app on this device is adding an account: keep their progress, skip the quiz.
  const upgrading = state.onboarded;
  const [name, setName] = useState(state.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  async function submit() {
    setErr(''); setInfo('');
    if (mode === 'signup' && !name.trim()) return setErr('What should we call you?');
    if (supabase) {
      if (!email.includes('@') || password.length < 8) return setErr('Enter your email and a password of at least 8 characters.');
      setBusy(true);
      const res = mode === 'signup'
        ? await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: name.trim() }, emailRedirectTo: appUrl() } })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setBusy(false);
      if (res.error) return setErr(res.error.message);
      if (mode === 'signup' && !res.data.session) {
        if (upgrading) update((s) => { s.name = name.trim(); s.email = email.trim(); });
        setInfo('Check your email and tap the link to confirm your account, then sign in here.');
        setMode('signin');
        return;
      }
      if (mode === 'signin') {
        // Came from the delete-account page: go back to it, now signed in.
        if (params.next === 'delete-account' && router.canGoBack()) router.back();
        else router.replace(params.next === 'delete-account' ? '/delete-account' : '/');
        return;
      }
    }
    update((s) => { s.name = name.trim(); s.email = email.trim(); });
    router.replace(upgrading ? '/today' : '/quiz');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Glass style={{ marginTop: 40, gap: 16 }}>
        <Eyebrow>{mode === 'signin' ? 'Welcome back' : upgrading ? 'Free account' : 'Step 1 of 3'}</Eyebrow>
        <H2>{mode === 'signup' ? 'Create your Anothen account' : 'Sign in to Anothen'}</H2>
        {mode === 'signup' && upgrading ? <P muted style={{ fontSize: 14 }}>Back up your progress and grow with friends. Everything you’ve done on this device comes with you.</P> : null}
        {mode === 'signup' ? <Field label="First name" value={name} onChangeText={setName} placeholder="Your name" autoComplete="given-name" /> : null}
        {supabase ? (
          <>
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'password'} />
          </>
        ) : (
          <P muted style={{ fontSize: 14 }}>Accounts aren’t switched on yet, so your progress is saved on this device.</P>
        )}
        {err ? <Text style={{ color: C.danger, fontFamily: F.bodySemi }}>{err}</Text> : null}
        {info ? <Text style={{ color: C.mint, fontFamily: F.bodySemi }}>{info}</Text> : null}
        <Button title={mode === 'signup' ? 'Continue' : 'Sign in'} onPress={submit} loading={busy} />
        {supabase && mode === 'signin' ? (
          <Text accessibilityRole="link" onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })} style={{ color: C.cyan, fontFamily: F.bodySemi, fontSize: 14, textAlign: 'center', paddingVertical: 8 }}>
            Forgot password?
          </Text>
        ) : null}
        {supabase && mode === 'signup' ? (
          <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.mute, textAlign: 'center' }}>
            Your journal is private to you. See our{' '}
            <Text accessibilityRole="link" onPress={() => openPage(PRIVACY_URL)} style={{ color: C.cyan, fontFamily: F.bodySemi }}>Privacy Policy</Text>.
          </Text>
        ) : null}
        {supabase ? (
          <View style={{ alignItems: 'center' }}>
            <Button kind="ghost" small title={mode === 'signup' ? 'I already have an account' : 'Create a new account'} onPress={() => setMode(mode === 'signup' ? 'signin' : 'signup')} />
          </View>
        ) : null}
      </Glass>
    </Screen>
  );
}
