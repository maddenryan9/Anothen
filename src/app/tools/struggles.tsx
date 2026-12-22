import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { HelpRow } from '@/components/help-row';
import { BackRow, Rise } from '@/components/tools-ui';
import { Glass, H1, P, Screen } from '@/components/ui';
import { CALM, CALM_GLOW, STRUGGLES } from '@/content/struggles';
import { tap } from '@/lib/feel';
import { C, F } from '@/lib/theme';

export default function Struggles() {
  return (
    <Screen glow={CALM_GLOW} glow2="rgba(157,196,255,0.05)">
      <BackRow />
      <Rise>
        <H1 style={{ marginBottom: 4 }}>I’m struggling with…</H1>
        <P muted style={{ marginBottom: 16 }}>God isn’t surprised or disappointed. Pick one and take a few minutes with Him. We don’t save what you open.</P>
        <HelpRow />
      </Rise>
      <View style={{ gap: 10, marginTop: 16 }}>
        {STRUGGLES.map((t, i) => (
          <Rise key={t.id} delay={60 + i * 40}>
            <Pressable onPress={() => { tap(); router.push({ pathname: '/tools/struggle/[id]', params: { id: t.id } }); }} accessibilityRole="button" accessibilityLabel={t.name}>
              {({ pressed }) => (
                <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 12, transform: [{ scale: pressed ? 0.985 : 1 }] }}>
                  <Text style={{ flex: 1, fontFamily: F.display, color: C.ink, fontSize: 17 }}>{t.name}</Text>
                  <Text style={{ color: CALM, fontFamily: F.bodyBold, fontSize: 18 }}>→</Text>
                </Glass>
              )}
            </Pressable>
          </Rise>
        ))}
      </View>
    </Screen>
  );
}
