import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';

import { BackRow, Burst, Ripples, Rise, useEnter, useLoop } from '@/components/tools-ui';
import { Button, Chip, Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { DECLARATIONS, DECLARATION_GROUPS, type Declaration } from '@/content/tools';
import { success, tap } from '@/lib/feel';
import { C, F } from '@/lib/theme';

const GOLD = '#ffd27a';
const colorOf = (g: string) => DECLARATION_GROUPS.find((x) => x.id === g)?.color ?? GOLD;

export default function Declarations() {
  const { group: start } = useLocalSearchParams<{ group?: string }>();
  const [group, setGroup] = useState<string | null>(DECLARATION_GROUPS.some((g) => g.id === start) ? start! : null);
  const [i, setI] = useState(0);
  const [fire, setFire] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const list = group ? DECLARATIONS.filter((d) => d.group === group) : DECLARATIONS;
  const d = list[i % list.length];

  const pick = (g: string | null) => { setGroup(g); setI(0); };
  const next = () => { success(); setFire((f) => f + 1); setI((n) => (n + 1) % list.length); };
  const prev = () => { tap(); setI((n) => (n - 1 + list.length) % list.length); };

  return (
    <Screen glow="rgba(255,210,122,0.14)" glow2="rgba(198,255,58,0.08)">
      <BackRow title="Who I am in Christ" color={GOLD} />
      <H1 style={{ marginBottom: 4 }}>Who God says I am</H1>
      <P muted style={{ marginBottom: 14 }}>Read each one out loud. Speak it over your life until you believe it more than any old label.</P>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
        <Chip label="All" on={!group} color={GOLD} onPress={() => pick(null)} />
        {DECLARATION_GROUPS.map((g) => <Chip key={g.id} label={g.label} on={group === g.id} color={g.color} onPress={() => pick(g.id)} />)}
      </ScrollView>

      <DeclareCard key={`${group}-${i}`} d={d} fire={fire} />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <Button kind="ghost" title="←" onPress={prev} style={{ width: 64 }} />
        <Button title="Amen. Next →" onPress={next} style={{ flex: 1 }} />
      </View>
      <Text style={{ fontFamily: F.bodySemi, color: C.faint, fontSize: 12, textAlign: 'center', marginTop: 10 }}>{(i % list.length) + 1} of {list.length}</Text>

      <View style={{ marginTop: 26, marginBottom: 10 }}><Eyebrow color={GOLD}>{group ? DECLARATION_GROUPS.find((g) => g.id === group)?.label : 'All declarations'}</Eyebrow></View>
      <View style={{ gap: 10 }}>
        {list.map((x, n) => {
          const c = colorOf(x.group), on = open === x.ref;
          return (
            <Rise key={x.ref} delay={Math.min(n, 10) * 40}>
              <Pressable onPress={() => { tap(); setOpen(on ? null : x.ref); }} accessibilityRole="button" accessibilityLabel={x.say}>
                <Glass style={{ borderLeftWidth: 3, borderLeftColor: c, gap: 6 }}>
                  <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16, lineHeight: 22 }}>{x.say}</Text>
                  <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 12, letterSpacing: 1.2 }}>{x.ref.toUpperCase()}{on ? '' : '  ·  tap for verse'}</Text>
                  {on ? <Text style={{ fontFamily: F.serifItalic, color: C.mute, fontSize: 15, lineHeight: 23 }}>“{x.text}”</Text> : null}
                </Glass>
              </Pressable>
            </Rise>
          );
        })}
      </View>
      <View style={{ height: 30 }} />
    </Screen>
  );
}

function DeclareCard({ d, fire }: { d: Declaration; fire: number }) {
  const c = colorOf(d.group);
  const enter = useEnter(0, 520);
  const glow = useLoop(3200);
  return (
    <Animated.View style={{ opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }}>
      <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: c }}>
        <LinearGradient colors={[`${c}33`, 'rgba(5,11,20,0.85)', 'rgba(1,2,6,0.95)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ padding: 22, minHeight: 280, justifyContent: 'center' }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: -40, left: 0, right: 0, alignItems: 'center' }}>
            <Ripples color={c} size={180} n={2} ms={3600} />
          </View>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: '20%', right: '20%', height: 2, backgroundColor: c, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }), shadowColor: c, shadowOpacity: 1, shadowRadius: 14 }} />
          <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 11, letterSpacing: 2.4, textAlign: 'center', marginBottom: 12 }}>IN CHRIST</Text>
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 27, lineHeight: 34, textAlign: 'center', textShadowColor: c, textShadowRadius: 18 }}>{d.say}</Text>
          <View style={{ height: 1, backgroundColor: C.line, marginVertical: 16, marginHorizontal: 30 }} />
          <Text style={{ fontFamily: F.serifItalic, color: C.mute, fontSize: 15, lineHeight: 23, textAlign: 'center' }}>“{d.text}”</Text>
          <Text style={{ fontFamily: F.bodyBold, color: c, fontSize: 12, letterSpacing: 1.6, textAlign: 'center', marginTop: 10 }}>{d.ref.toUpperCase()} · BSB</Text>
          <Burst fire={fire} color={c} size={220} />
        </LinearGradient>
      </View>
    </Animated.View>
  );
}
