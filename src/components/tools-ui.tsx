import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import Svg, { Path } from 'react-native-svg';

import { tap } from '@/lib/feel';
import { C, F } from '@/lib/theme';

export const ND = Platform.OS !== 'web'; // native driver where it exists

/** 0 -> 1 -> 0 forever (or 0 -> 1 repeating when `bounce` is false). */
export function useLoop(ms: number, { delay = 0, bounce = true }: { delay?: number; bounce?: boolean } = {}) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const one = bounce
      ? Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ])
      : Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: ND });
    const loop = Animated.loop(one, { iterations: -1, resetBeforeIteration: !bounce });
    const t = setTimeout(() => loop.start(), delay);
    return () => { clearTimeout(t); loop.stop(); };
  }, [v, ms, delay, bounce]);
  return v;
}

/** 0 -> 1 once, after `delay`. Pass `run` false to hold at 0. */
export function useEnter(delay = 0, ms = 600, run = true, spring = false) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!run) { v.setValue(0); return; }
    const a = spring
      ? Animated.spring(v, { toValue: 1, friction: 6, tension: 60, useNativeDriver: ND })
      : Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: ND });
    const t = setTimeout(() => a.start(), delay);
    return () => { clearTimeout(t); a.stop(); };
  }, [v, delay, ms, run, spring]);
  return v;
}

/** Children fade and float up into place. */
export function Rise({ children, delay = 0, run = true, dist = 18, style }: { children: ReactNode; delay?: number; run?: boolean; dist?: number; style?: StyleProp<ViewStyle> }) {
  const v = useEnter(delay, 650, run);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dist, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** A ring of light particles that flies outward once each time `fire` changes. */
export function Burst({ fire, color, size = 160, count = 14 }: { fire: number; color: string; size?: number; count?: number }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!fire) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
  }, [fire, v]);
  if (!fire) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const r = size / 2 * (0.7 + (i % 3) * 0.15);
        const d = 4 + (i % 3) * 2;
        return (
          <Animated.View key={i} style={{
            position: 'absolute', width: d, height: d, borderRadius: d, left: -d / 2, top: -d / 2, backgroundColor: color,
            opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * r] }) },
              { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * r] }) },
            ],
          }} />
        );
      })}
    </View>
  );
}

/** Soft rings that ripple out from the center forever. */
export function Ripples({ color, size, n = 3, ms = 3200 }: { color: string; size: number; n?: number; ms?: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: n }, (_, i) => <Ripple key={i} color={color} size={size} ms={ms} delay={(ms / n) * i} />)}
    </View>
  );
}
function Ripple({ color, size, ms, delay }: { color: string; size: number; ms: number; delay: number }) {
  const v = useLoop(ms, { delay, bounce: false });
  return (
    <Animated.View style={{
      position: 'absolute', width: size, height: size, borderRadius: size, borderWidth: 1.5, borderColor: color,
      opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.7, 0] }),
      transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }],
    }} />
  );
}

export function BackRow({ title, color = C.mute, onBack }: { title?: string; color?: string; onBack?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
      <Pressable hitSlop={14} accessibilityRole="button" accessibilityLabel="Back"
        onPress={() => { tap(); if (onBack) onBack(); else if (router.canGoBack()) router.back(); else router.replace('/tools'); }}
        style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.glass }}>
        <Text style={{ color: C.ink, fontSize: 20, marginTop: -2 }}>‹</Text>
      </Pressable>
      {title ? <Text style={{ fontFamily: F.bodyBold, color, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase' }}>{title}</Text> : null}
    </View>
  );
}

/** A thin bar that fills smoothly to `value` (0..1). */
export function Bar({ value, color, height = 6 }: { value: number; color: string; height?: number }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(v, { toValue: value, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [v, value]);
  return (
    <View style={{ height, borderRadius: height, backgroundColor: 'rgba(190,255,150,0.12)', overflow: 'hidden' }}>
      <Animated.View style={{ height, borderRadius: height, backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

const ip = (c: string) => ({ stroke: c, strokeWidth: 1.9, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });
export function HandsIcon({ c, size = 26 }: { c: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 21V9.5L9.5 4.2a1.3 1.3 0 0 0-2.4.9L8.6 10 5 13.5V18l3 3M12 21V9.5l2.5-5.3a1.3 1.3 0 0 1 2.4.9L15.4 10l3.6 3.5V18l-3 3" {...ip(c)} /></Svg>;
}
export function CardsIcon({ c, size = 26 }: { c: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M7 3h11a2 2 0 0 1 2 2v12M4 7h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM6 12h7M6 16h5" {...ip(c)} /></Svg>;
}
export function BookIcon({ c, size = 26 }: { c: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 6.5C10 5 7 4.5 3 5v13.5c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5V20" {...ip(c)} /></Svg>;
}
export function CrownIcon({ c, size = 26 }: { c: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5L3 8zM5 21h14" {...ip(c)} /></Svg>;
}
export function HeartIcon({ c, size = 26 }: { c: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 20.5S3.5 15.5 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 6.3-8.5 11.3-8.5 11.3z" {...ip(c)} /></Svg>;
}
