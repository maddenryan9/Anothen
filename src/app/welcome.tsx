import { router } from 'expo-router';
import { View } from 'react-native';

import { Logo } from '@/components/logo';
import { Button, Eyebrow, H1, P, Screen } from '@/components/ui';
import { cloudEnabled } from '@/lib/supabase';
import { F } from '@/lib/theme';

export default function Welcome() {
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', paddingTop: 48, gap: 20 }}>
        <Logo size={120} />
        <Eyebrow>Anothen means “from above” · John 3:3</Eyebrow>
        <H1 style={{ fontSize: 44, lineHeight: 50, textAlign: 'center' }}>Born from above.</H1>
        <P muted style={{ textAlign: 'center', fontFamily: F.serifItalic, fontSize: 18 }}>The old is gone. The new is here.</P>
        <P style={{ textAlign: 'center', marginTop: 8 }}>
          A clear path from your first yes to Jesus to making disciples yourself. Short videos, Scripture, prayer and real challenges,
          one step a day.
        </P>
      </View>
      <View style={{ gap: 12, marginTop: 40 }}>
        <Button title="Start my journey" onPress={() => router.push('/signup')} />
        {cloudEnabled ? <Button kind="ghost" title="I already have an account" onPress={() => router.push({ pathname: '/signup', params: { mode: 'signin' } })} /> : null}
      </View>
    </Screen>
  );
}
