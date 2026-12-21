import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { useLoop } from '@/components/tools-ui';
import { C, F } from '@/lib/theme';

/** Re-renders every second. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

const pad = (n: number) => String(n).padStart(2, '0');
export function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** Big ticking countdown: four glowing cells. */
export function Countdown({ to, color }: { to: Date; color: string }) {
  const now = useNow();
  const p = parts(to.getTime() - now.getTime());
  const cells: [string, string][] = [[String(p.d), p.d === 1 ? 'DAY' : 'DAYS'], [pad(p.h), 'HRS'], [pad(p.m), 'MIN'], [pad(p.s), 'SEC']];
  return (
    <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="timer" accessibilityLabel={`Starts in ${p.d} days, ${p.h} hours, ${p.m} minutes`}>
      {cells.map(([v, l], i) => (
        <View key={l} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: i === 0 ? color : C.line, backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <Text style={{ fontFamily: F.displayHeavy, fontSize: 30, lineHeight: 34, color: i === 0 ? color : C.ink, textShadowColor: color, textShadowRadius: 14, fontVariant: ['tabular-nums'] }}>{v}</Text>
          <Text style={{ fontFamily: F.bodyBold, fontSize: 10, letterSpacing: 1.8, color: C.mute, marginTop: 2 }}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

/** One-line countdown for small cards: "12d 04:33:21". */
export function MiniCountdown({ to, color }: { to: Date; color: string }) {
  const now = useNow();
  const p = parts(to.getTime() - now.getTime());
  return (
    <Text style={{ fontFamily: F.displayHeavy, fontSize: 20, color, textShadowColor: color, textShadowRadius: 12, fontVariant: ['tabular-nums'] }}>
      {p.d}d {pad(p.h)}:{pad(p.m)}:{pad(p.s)}
    </Text>
  );
}

/** A bar of segments, one per day: done days lit, today pulsing. */
export function DayBar({ length, done, today, color }: { length: number; done: number[]; today: number; color: string }) {
  const pulse = useLoop(1600);
  const set = new Set(done);
  return (
    <View style={{ flexDirection: 'row', gap: length > 30 ? 2 : 3 }}>
      {Array.from({ length }, (_, i) => {
        const n = i + 1, on = set.has(n), now = n === today && !on;
        const seg = { flex: 1, height: 8, borderRadius: 3 };
        if (now) return <Animated.View key={n} style={[seg, { backgroundColor: color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.9] }) }]} />;
        return <View key={n} style={[seg, on ? { backgroundColor: color, shadowColor: color, shadowOpacity: 0.9, shadowRadius: 6 } : { backgroundColor: 'rgba(190,255,150,0.10)' }]} />;
      })}
    </View>
  );
}

/** The season emblem: a glowing orb with a flame of light inside. */
export function SeasonOrb({ color, size = 84 }: { color: string; size?: number }) {
  const glow = useLoop(2600);
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.05] }) }] }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="orb" cx="50%" cy="55%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.55} />
            <Stop offset="0.6" stopColor={color} stopOpacity={0.12} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={50} cy={50} r={48} fill="url(#orb)" />
        <Circle cx={50} cy={50} r={34} stroke={color} strokeOpacity={0.5} strokeWidth={1.2} fill="none" strokeDasharray="3 5" />
        <Path d="M50 24c6 10 16 17 16 31a16 16 0 0 1-32 0c0-8 4-12 7-16 1 5 3 8 6 9-1-9 1-17 3-24z" stroke={color} strokeWidth={2.6} strokeLinejoin="round" fill="none" />
        <Path d="M50 50c3 4 6 7 6 12a6 6 0 0 1-12 0c0-4 3-8 6-12z" fill="#fff" fillOpacity={0.85} />
      </Svg>
    </Animated.View>
  );
}
