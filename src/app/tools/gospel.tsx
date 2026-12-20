import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GospelScene } from '@/components/gospel-scenes';
import { Rise, useEnter } from '@/components/tools-ui';
import { Button } from '@/components/ui';
import { GOSPEL, NEXT_STEPS, NEXT_VERSE, WELCOME, type GospelSlide } from '@/content/tools';
import { success, tap } from '@/lib/feel';
import { useStore } from '@/lib/store';
import { C, F, MAX_W } from '@/lib/theme';

// "Share the gospel": seven animated slides a believer can hand to a friend,
// ending in a prayer to receive Jesus and a welcome with next steps.
export default function Gospel() {
  const { width, height } = useWindowDimensions();
  const { updateTools } = useStore();
  const [idx, setIdx] = useState(0);
  const [yes, setYes] = useState(false);
  const [notYet, setNotYet] = useState(false);
  const ref = useRef<ScrollViewInstance>(null);
  const pages: GospelSlide[] = yes ? [...GOSPEL, WELCOME] : GOSPEL;
  const slide = pages[idx] ?? pages[0];
  const compact = height < 760;

  useEffect(() => { updateTools((t) => { t.gospel.shown += 1; }); }, [updateTools]);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(pages.length - 1, i));
    tap();
    setIdx(n);
    ref.current?.scrollTo({ x: n * width, animated: true });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const n = Math.round(e.nativeEvent.contentOffset.x / width);
    if (n !== idx && n >= 0 && n < pages.length) setIdx(n);
  };
  const sayYes = () => {
    success();
    setYes(true);
    updateTools((t) => { t.gospel.yes += 1; });
    setTimeout(() => { setIdx(GOSPEL.length); ref.current?.scrollTo({ x: GOSPEL.length * width, animated: true }); }, 60);
  };

  // Arrow keys on a computer.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const h = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(idx + 1); if (e.key === 'ArrowLeft') go(idx - 1); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const isPray = slide.scene === 'pray';
  const isNew = slide.scene === 'new';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BgFade slide={slide} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {/* story bars + close */}
        <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
            {GOSPEL.map((g, i) => (
              <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                <View style={{ height: 3, width: i <= idx ? '100%' : '0%', backgroundColor: i <= idx ? slide.color : 'transparent' }} />
              </View>
            ))}
          </View>
          <Pressable hitSlop={14} accessibilityLabel="Close" onPress={() => { tap(); if (router.canGoBack()) router.back(); else router.replace('/tools'); }}>
            <Text style={{ color: C.mute, fontSize: 22 }}>✕</Text>
          </Pressable>
        </View>

        <ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={32}
          style={{ flex: 1 }}>
          {pages.map((p, i) => (
            <ScrollView key={p.scene} style={{ width }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 12 }} showsVerticalScrollIndicator={false}>
              <Page slide={p} active={i === idx} compact={compact} notYet={notYet && p.scene === 'pray'} />
            </ScrollView>
          ))}
        </ScrollView>

        {/* controls */}
        <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 10, paddingTop: 6, gap: 10 }}>
          {isPray && !yes ? (
            <>
              <Button title="I prayed this prayer" onPress={sayYes} />
              <Button kind="ghost" title={notYet ? 'Read about Jesus in John' : 'Not yet'} onPress={() => {
                if (notYet) router.replace({ pathname: '/tools/reading', params: { plan: 'rooted' } });
                else { tap(); setNotYet(true); }
              }} />
            </>
          ) : isNew ? (
            <>
              <Button title="Start lesson 1: Made New" onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: 'made-new' } })} />
              <Button kind="ghost" title="Done" onPress={() => (router.canGoBack() ? router.back() : router.replace('/tools'))} />
            </>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              {idx > 0 ? (
                <Pressable onPress={() => go(idx - 1)} accessibilityLabel="Back" style={{ width: 54, height: 54, borderRadius: 27, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.glass }}>
                  <Text style={{ color: C.ink, fontSize: 24, marginTop: -2 }}>‹</Text>
                </Pressable>
              ) : null}
              <Button style={{ flex: 1 }} title={idx === 0 ? 'Begin' : 'Next'} onPress={() => go(idx + 1)} />
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

// The background color washes from one slide's light to the next.
function BgFade({ slide }: { slide: GospelSlide }) {
  const [layers, setLayers] = useState([slide]);
  if (layers[layers.length - 1] !== slide) setLayers([...layers.slice(-1), slide]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {layers.map((s, i) => <BgLayer key={s.scene + i} slide={s} fadeIn={i > 0} />)}
    </View>
  );
}
function BgLayer({ slide, fadeIn }: { slide: GospelSlide; fadeIn: boolean }) {
  const v = useEnter(0, 700, fadeIn);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeIn ? v : 1 }]}>
      <LinearGradient colors={[`rgba(${slide.rgb},0.20)`, C.bg, C.bg]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['transparent', `rgba(${slide.rgb},0.10)`]} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

function Page({ slide, active, compact, notYet }: { slide: GospelSlide; active: boolean; compact: boolean; notYet: boolean }) {
  const isPray = slide.scene === 'pray';
  const isNew = slide.scene === 'new';
  const sceneScale = isPray ? (compact ? 0.4 : 0.5) : isNew ? (compact ? 0.55 : 0.7) : compact ? 0.78 : 1;
  return (
    <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 24, alignItems: 'center' }}>
      <View style={{ height: 240 * sceneScale, alignItems: 'center', justifyContent: 'center', marginBottom: compact ? 8 : 18 }}>
        <View style={{ transform: [{ scale: sceneScale }] }}>
          <GospelScene scene={slide.scene} color={slide.color} active={active} />
        </View>
      </View>
      <View style={{ alignSelf: 'stretch', gap: 10 }}>
        <Rise run={active} delay={150}>
          <Text style={{ fontFamily: F.bodyBold, color: slide.color, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', textAlign: 'center' }}>{slide.kicker}</Text>
        </Rise>
        <Rise run={active} delay={280}>
          <Text style={{ fontFamily: F.displayHeavy, color: C.ink, fontSize: compact ? 28 : 33, lineHeight: compact ? 34 : 40, textAlign: 'center', letterSpacing: -0.5 }}>{slide.title}</Text>
        </Rise>
        <Rise run={active} delay={420}>
          {isPray ? (
            <View style={{ borderRadius: 22, borderWidth: 1, borderColor: `rgba(${slide.rgb},0.4)`, backgroundColor: 'rgba(0,0,0,0.35)', padding: 20, marginTop: 4 }}>
              <Text style={{ fontFamily: F.serif, color: C.ink, fontSize: compact ? 16 : 18, lineHeight: compact ? 25 : 28 }}>{slide.body}</Text>
            </View>
          ) : (
            <Text style={{ fontFamily: F.body, color: '#c9dde2', fontSize: 17, lineHeight: 26, textAlign: 'center' }}>{slide.body}</Text>
          )}
        </Rise>
        {notYet ? (
          <Rise run delay={0}>
            <Text style={{ fontFamily: F.serifItalic, color: slide.color, fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 6 }}>
              That’s okay. God isn’t going anywhere. Keep asking questions, and read about Jesus for yourself.
            </Text>
          </Rise>
        ) : null}
        {slide.verse ? (
          <Rise run={active} delay={600}>
            <View style={{ marginTop: 8, borderLeftWidth: 3, borderLeftColor: slide.color, paddingLeft: 14, paddingVertical: 4 }}>
              <Text style={{ fontFamily: F.serifItalic, color: C.ink, fontSize: 16, lineHeight: 25 }}>“{slide.verse.text}”</Text>
              <Text style={{ fontFamily: F.bodyBold, color: slide.color, fontSize: 13, marginTop: 6 }}>{slide.verse.ref}</Text>
            </View>
          </Rise>
        ) : null}
        {isNew ? (
          <View style={{ gap: 10, marginTop: 10 }}>
            {NEXT_STEPS.map((s, i) => (
              <Rise key={s.title} run={active} delay={800 + i * 160}>
                <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.glass, padding: 14 }}>
                  <Text style={{ fontSize: 26 }}>{s.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 16 }}>{s.title}</Text>
                    <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 14, lineHeight: 20 }}>{s.body}</Text>
                  </View>
                </View>
              </Rise>
            ))}
            <Rise run={active} delay={1300}>
              <Text style={{ fontFamily: F.serifItalic, color: C.mute, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 4 }}>“{NEXT_VERSE.text}” {NEXT_VERSE.ref}</Text>
            </Rise>
          </View>
        ) : null}
      </View>
    </View>
  );
}
