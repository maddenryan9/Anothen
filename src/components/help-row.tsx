import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { CALM } from '@/content/struggles';
import { tap } from '@/lib/feel';
import { C, F } from '@/lib/theme';

/** The one-tap way to crisis help, near the top of every "I'm struggling with…" screen. */
export function HelpRow() {
  return (
    <Pressable onPress={() => { tap(); router.push('/tools/help'); }} accessibilityRole="button" accessibilityLabel="In crisis? Get help now"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, borderColor: CALM, backgroundColor: 'rgba(157,196,255,0.10)', paddingVertical: 12, paddingHorizontal: 16, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.bodySemi, color: C.ink, fontSize: 14, lineHeight: 20 }}>In crisis, or thinking about hurting yourself?</Text>
        <Text style={{ fontFamily: F.bodyBold, color: CALM, fontSize: 14, lineHeight: 20 }}>Talk to someone now</Text>
      </View>
      <Text style={{ color: CALM, fontFamily: F.bodyBold, fontSize: 18 }}>→</Text>
    </Pressable>
  );
}
