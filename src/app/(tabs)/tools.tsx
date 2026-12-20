import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BookIcon, CardsIcon, CrownIcon, HandsIcon, Ripples, Rise, useLoop } from '@/components/tools-ui';
import { Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { TOTAL_CHAPTERS } from '@/content/bible';
import { DECLARATIONS } from '@/content/tools';
import { MASTERED, activePrayers, answeredPrayers, readSet, verseDeck } from '@/lib/tools';

export default function Tools() {
  const { state } = useStore();
  const g = state.tools.gospel;
  const praying = activePrayers(state).length;
  const answered = answeredPrayers(state).length;
  const deck = verseDeck(state);
  const mastered = deck.filter((d) => d.level >= MASTERED).length;
  const read = readSet(state).size;

  return (
    <Screen glow="rgba(198,255,58,0.14)" glow2="rgba(255,179,71,0.07)">
      <Rise><Eyebrow>Tools</Eyebrow></Rise>
      <Rise delay={80}><H1 style={{ marginTop: 6, marginBottom: 16 }}>Equipped to go</H1></Rise>

      <Rise delay={160}>
        <Pressable onPress={() => { tap(); router.push('/tools/gospel'); }} accessibilityRole="button" accessibilityLabel="Share the gospel">
          {({ pressed }) => (
            <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,210,122,0.45)', transform: [{ scale: pressed ? 0.985 : 1 }] }}>
              <LinearGradient colors={['rgba(255,210,122,0.26)', 'rgba(198,255,58,0.08)', 'rgba(1,2,6,0.6)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Eyebrow color={C.gold}>Share the gospel</Eyebrow>
                  <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 25, lineHeight: 30 }}>Show a friend who Jesus is</Text>
                  <P muted style={{ fontSize: 14, lineHeight: 20 }}>Seven animated swipes, ending with a prayer to receive Jesus. Hand them your phone.</P>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    <Pill text={`Shared ${g.shown}×`} />
                    {g.yes ? <Pill text={`🎉 ${g.yes} said yes`} color={C.gold} /> : null}
                  </View>
                </View>
                <CrossGlow />
              </LinearGradient>
            </View>
          )}
        </Pressable>
      </Rise>

      <View style={{ gap: 12, marginTop: 14 }}>
        <Rise delay={240}>
          <ToolCard href="/tools/declarations" color="#ffd27a" title="Who I am in Christ" icon={<CrownIcon c="#ffd27a" />}
            line={`${DECLARATIONS.length} declarations to speak over your life`} />
        </Rise>
        <Rise delay={320}>
          <ToolCard href="/tools/prayer" color="#ffb347" title="Prayer list" icon={<HandsIcon c="#ffb347" />}
            line={praying ? `${praying} praying${answered ? ` · ${answered} answered 🙌` : ''}` : 'Keep the people on your heart in one place'} />
        </Rise>
        <Rise delay={400}>
          <ToolCard href="/tools/verses" color="#7df9ff" title="Verse memory" icon={<CardsIcon c="#7df9ff" />}
            line={`${mastered} of ${deck.length} verses mastered`} />
        </Rise>
        <Rise delay={480}>
          <ToolCard href="/tools/reading" color="#7dffa8" title="Bible reading plan" icon={<BookIcon c="#7dffa8" />}
            line={`All 66 books · ${read.toLocaleString()} of ${TOTAL_CHAPTERS.toLocaleString()} chapters`} />
        </Rise>
        <Rise delay={560}>
          <Pressable onPress={() => { tap(); router.push('/community'); }}>
            <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
              <Text style={{ fontSize: 20 }}>💬</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 15 }}>Community</Text>
                <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13 }}>Stage rooms and the testimony wall</Text>
              </View>
              <Text style={{ color: C.magenta, fontFamily: F.bodyBold }}>→</Text>
            </Glass>
          </Pressable>
        </Rise>
      </View>
    </Screen>
  );
}

function Pill({ text, color = C.mute }: { text: string; color?: string }) {
  return (
    <View style={{ borderRadius: 999, borderWidth: 1, borderColor: C.line, paddingVertical: 4, paddingHorizontal: 10, backgroundColor: 'rgba(0,0,0,0.3)' }}>
      <Text style={{ fontFamily: F.bodyBold, color, fontSize: 12 }}>{text}</Text>
    </View>
  );
}

function CrossGlow() {
  const pulse = useLoop(2400);
  return (
    <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
      <Ripples color={C.gold} size={92} n={2} ms={2800} />
      <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.08] }) }] }}>
        <Svg width={44} height={64} viewBox="0 0 44 64">
          <Path d="M22 4 V60 M6 20 H38" stroke={C.gold} strokeWidth={7} strokeLinecap="round" />
          <Path d="M22 4 V60 M6 20 H38" stroke="#fff" strokeOpacity={0.6} strokeWidth={2.5} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

function ToolCard({ href, color, title, line, icon }: { href: Href; color: string; title: string; line: string; icon: ReactNode }) {
  return (
    <Pressable onPress={() => { tap(); router.push(href); }} accessibilityRole="button" accessibilityLabel={title}>
      {({ pressed }) => (
        <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 14, transform: [{ scale: pressed ? 0.985 : 1 }] }}>
          <View style={{ width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color, backgroundColor: 'rgba(0,0,0,0.35)', shadowColor: color, shadowOpacity: 0.6, shadowRadius: 12 }}>
            {icon}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 17 }}>{title}</Text>
            <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 13, lineHeight: 18 }}>{line}</Text>
          </View>
          <Text style={{ color, fontFamily: F.bodyBold, fontSize: 18 }}>→</Text>
        </Glass>
      )}
    </Pressable>
  );
}

