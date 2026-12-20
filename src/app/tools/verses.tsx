import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';

import { BackRow, Burst, ND, Rise } from '@/components/tools-ui';
import { Button, Chip, H1, P, Screen } from '@/components/ui';
import { LESSONS } from '@/content';
import { success, tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';
import { MASTERED, firstLetters, verseDeck, type DeckCard } from '@/lib/tools';

const CYAN = '#7df9ff';

export default function Verses() {
  const { state, updateTools } = useStore();
  const { ref: startRef } = useLocalSearchParams<{ ref?: string }>();
  const deck = verseDeck(state);
  // Practice order: verses still being learned first, this week's verse on top.
  const [order] = useState(() => {
    const d = [...deck].sort((a, b) => (Number(b.current) - Number(a.current)) || a.level - b.level);
    if (startRef) d.sort((a, b) => Number(b.ref === startRef) - Number(a.ref === startRef));
    return d.map((c) => c.ref);
  });
  const [i, setI] = useState(0);
  const [mode, setMode] = useState<'full' | 'letters'>('full');
  const [fire, setFire] = useState(0);
  const card = deck.find((c) => c.ref === order[i % order.length]);
  const mastered = deck.filter((d) => d.level >= MASTERED).length;
  const locked = LESSONS.length - deck.length;

  const grade = (knew: boolean) => {
    if (!card) return;
    if (knew) { success(); setFire((f) => f + 1); } else tap();
    updateTools((t) => {
      const cur = t.verses[card.ref]?.level ?? 0;
      t.verses[card.ref] = { level: knew ? Math.min(MASTERED, cur + 1) : Math.max(0, cur - 1), seen: new Date().toISOString() };
    });
    setTimeout(() => setI((n) => n + 1), knew ? 380 : 120);
  };

  return (
    <Screen glow="rgba(125,249,255,0.14)" glow2="rgba(143,59,255,0.08)">
      <BackRow title="Verse memory" color={CYAN} />
      <H1 style={{ marginBottom: 4 }}>Hide it in your heart</H1>
      <P muted style={{ marginBottom: 14 }}>Say the verse out loud, then tap the card to check. {mastered} of {deck.length} mastered.</P>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        <Chip label="Full verse" on={mode === 'full'} color={CYAN} onPress={() => setMode('full')} />
        <Chip label="First letters" on={mode === 'letters'} color={CYAN} onPress={() => setMode('letters')} />
      </View>

      {card ? (
        <>
          <FlipCard key={`${card.ref}-${i}`} card={card} mode={mode} fire={fire} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Button kind="ghost" title="Still learning" onPress={() => grade(false)} style={{ flex: 1 }} />
            <Button title="I know it ✓" onPress={() => grade(true)} style={{ flex: 1 }} />
          </View>
          <Text style={{ fontFamily: F.bodySemi, color: C.faint, fontSize: 12, textAlign: 'center', marginTop: 10 }}>Card {(i % order.length) + 1} of {order.length}</Text>
        </>
      ) : null}

      <Text style={{ fontFamily: F.bodyBold, color: CYAN, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', marginTop: 26, marginBottom: 10 }}>Your verses</Text>
      <View style={{ gap: 8 }}>
        {deck.map((d, k) => (
          <Rise key={d.ref} delay={k * 50}>
            <Pressable onPress={() => { tap(); setI(order.indexOf(d.ref)); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: card?.ref === d.ref ? CYAN : C.line, backgroundColor: C.glass, padding: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 15 }}>{d.ref}</Text>
                <Text style={{ fontFamily: F.body, color: STAGE_LOOK[d.lesson.stage].color, fontSize: 12 }}>{d.lesson.title}{d.current ? ' · this week' : ''}</Text>
              </View>
              <Dots level={d.level} />
            </Pressable>
          </Rise>
        ))}
        {locked > 0 ? <P muted style={{ fontSize: 13, textAlign: 'center', marginTop: 6 }}>🔒 {locked} more verses unlock as you climb.</P> : null}
      </View>
    </Screen>
  );
}

function Dots({ level }: { level: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: MASTERED }, (_, k) => (
        <View key={k} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: k < level ? CYAN : 'rgba(125,249,255,0.15)' }} />
      ))}
    </View>
  );
}

// Front: the reference. Tap: it flips over to the verse.
function FlipCard({ card, mode, fire }: { card: DeckCard; mode: 'full' | 'letters'; fire: number }) {
  const [flipped, setFlipped] = useState(false);
  const v = useState(() => new Animated.Value(0))[0];
  const enter = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 7, tension: 70, useNativeDriver: ND }).start();
  }, [enter]);
  const flip = () => {
    tap();
    Animated.timing(v, { toValue: flipped ? 0 : 1, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start();
    setFlipped(!flipped);
  };
  const look = STAGE_LOOK[card.lesson.stage];
  const face = {
    position: 'absolute' as const, left: 0, right: 0, top: 0, bottom: 0, borderRadius: 26, borderWidth: 1, padding: 24,
    alignItems: 'center' as const, justifyContent: 'center' as const, backfaceVisibility: 'hidden' as const,
  };
  return (
    <Animated.View style={{ height: 300, opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }, { rotate: enter.interpolate({ inputRange: [0, 1], outputRange: ['6deg', '0deg'] }) }] }}>
      <Pressable onPress={flip} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={flipped ? 'Show the reference' : 'Show the verse'}>
        <Animated.View style={[face, {
          borderColor: `rgba(${look.rgb},0.5)`, backgroundColor: '#061019',
          opacity: v.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] }),
          transform: [{ perspective: 1000 }, { rotateY: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }],
        }]}>
          <Text style={{ fontFamily: F.bodyBold, color: look.color, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase' }}>{card.lesson.title}{card.current ? ' · this week' : ''}</Text>
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: 34, lineHeight: 40, textAlign: 'center', marginTop: 10 }}>{card.ref}</Text>
          <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 14, marginTop: 18 }}>Say it out loud, then tap to flip</Text>
        </Animated.View>
        <Animated.View style={[face, {
          borderColor: CYAN, backgroundColor: '#04141a',
          opacity: v.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] }),
          transform: [{ perspective: 1000 }, { rotateY: v.interpolate({ inputRange: [0, 1], outputRange: ['-180deg', '0deg'] }) }],
        }]}>
          <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: mode === 'letters' ? 22 : 19, lineHeight: mode === 'letters' ? 34 : 30, textAlign: 'center', letterSpacing: mode === 'letters' ? 2 : 0 }}>
            {mode === 'letters' ? firstLetters(card.text) : card.text}
          </Text>
          <Text style={{ fontFamily: F.bodyBold, color: CYAN, fontSize: 14, marginTop: 14 }}>{card.ref}</Text>
        </Animated.View>
        <Burst fire={fire} color={CYAN} size={300} count={20} />
      </Pressable>
    </Animated.View>
  );
}
