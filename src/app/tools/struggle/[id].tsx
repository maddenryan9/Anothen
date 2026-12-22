import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { HelpRow } from '@/components/help-row';
import { BackRow, Rise } from '@/components/tools-ui';
import { Button, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { CALM, CALM_GLOW, struggleById } from '@/content/struggles';
import { C, F } from '@/lib/theme';

// One topic: Scripture, a short teaching, a prayer and one next step.
export default function StruggleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = struggleById(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/tools/struggles'));
  if (!t) return <Screen><BackRow onBack={back} /><P muted>This topic wasn’t found.</P></Screen>;
  const { go } = t;

  return (
    <Screen glow={CALM_GLOW} glow2="rgba(157,196,255,0.05)">
      <BackRow title={t.name} color={CALM} onBack={back} />
      <Rise>
        <H1 style={{ marginBottom: 14 }}>{t.title}</H1>
        <HelpRow />
      </Rise>

      <Rise delay={80} style={{ marginTop: 18, gap: 20 }}>
        <Glass style={{ gap: 8, borderLeftWidth: 3, borderLeftColor: CALM }}>
          <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: 19, lineHeight: 31 }}>{t.verse.text}</Text>
          <Text style={{ fontFamily: F.bodyBold, color: CALM, fontSize: 12, letterSpacing: 1.4 }}>{t.verse.ref.toUpperCase()} · BSB</Text>
        </Glass>

        <View style={{ gap: 12 }}>
          {t.teaching.map((p) => <P key={p} style={{ lineHeight: 26 }}>{p}</P>)}
        </View>

        <Glass style={{ gap: 6 }}>
          <Eyebrow color={CALM}>Pray</Eyebrow>
          <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 17, lineHeight: 28 }}>{t.prayer}</Text>
        </Glass>

        <Glass accent={CALM} style={{ gap: 6 }}>
          <Eyebrow color={CALM}>Your next step</Eyebrow>
          <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17, lineHeight: 25 }}>{t.step}</Text>
          {go ? <Button small kind="ghost" title={go.label} onPress={() => router.push(go.href)} style={{ marginTop: 10 }} /> : null}
        </Glass>

        <P muted style={{ fontSize: 14, lineHeight: 22 }}>{t.care}</P>
      </Rise>
    </Screen>
  );
}
