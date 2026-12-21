import { router } from 'expo-router';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { NEON, hexPath } from '@/components/badge';
import { Ripples, useLoop } from '@/components/tools-ui';
import { tap } from '@/lib/feel';
import { STREAK_GOALS, streakInfo, useStore, type DayMark, type StreakInfo } from '@/lib/store';
import { C, F } from '@/lib/theme';

// Restored days glow gold: grace, not a reset.
const GRACE = C.gold;

/** A spark in a hexagon: the streak's mark everywhere in the app. */
export function StreakGlyph({ size = 18, on = true }: { size?: number; on?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="sg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={NEON[0]} /><Stop offset="1" stopColor={NEON[2]} />
        </LinearGradient>
      </Defs>
      <Path d={hexPath(12, 12, 10.5)} fill="none" stroke={on ? 'url(#sg)' : C.faint} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M12 5.5 L13.4 10.6 L18 12 L13.4 13.4 L12 18.5 L10.6 13.4 L6 12 L10.6 10.6Z" fill={on ? 'url(#sg)' : C.faint} />
    </Svg>
  );
}

/** The one place the streak lives on Today: a small chip that opens the tracker. */
export function StreakChip() {
  const { state } = useStore();
  const st = streakInfo(state);
  const pulse = useLoop(1800);
  return (
    <Pressable onPress={() => { tap(); router.push('/streak'); }} accessibilityRole="button" accessibilityLabel={`${st.count}-day streak. Open streak tracker`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: st.litToday ? 'rgba(198,255,58,0.55)' : st.restoring ? 'rgba(255,210,122,0.6)' : C.line, backgroundColor: st.litToday ? 'rgba(198,255,58,0.10)' : C.glass, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 11 }}>
      <Animated.View style={{ opacity: st.litToday ? 1 : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }}>
        <StreakGlyph size={17} on={st.litToday || st.count > 0} />
      </Animated.View>
      <Text style={{ fontFamily: F.display, color: st.litToday ? C.cyan : C.ink, fontSize: 14 }}>{st.count}</Text>
    </Pressable>
  );
}

/** The streak reactor: spinning rings, a progress arc to the next mark, and the count in a glowing hex core. */
export function StreakCore({ st, size = 240 }: { st: StreakInfo; size?: number }) {
  const spin = useLoop(24000, { bounce: false });
  const spinBack = useLoop(36000, { bounce: false });
  const breathe = useLoop(3200);
  const r = 86, circ = 2 * Math.PI * r;
  const lit = st.litToday;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {lit ? <Ripples color={NEON[1]} size={size} n={3} ms={4200} /> : null}
      <Animated.View style={{ position: 'absolute', transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={size} height={size} viewBox="-120 -120 240 240">
          <Circle r={112} fill="none" stroke={NEON[1]} strokeOpacity={0.35} strokeWidth={1.2} strokeDasharray="1.5 7" />
          <Path d="M0 -104 A104 104 0 0 1 52 -90" fill="none" stroke={NEON[0]} strokeOpacity={0.8} strokeWidth={2} strokeLinecap="round" />
          <Path d="M0 104 A104 104 0 0 1 -52 90" fill="none" stroke={NEON[2]} strokeOpacity={0.8} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', transform: [{ rotate: spinBack.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] }) }] }}>
        <Svg width={size} height={size} viewBox="-120 -120 240 240">
          {Array.from({ length: 48 }, (_, i) => (
            <Path key={i} d={`M0 -${i % 4 === 0 ? 100 : 98} L0 -95`} stroke={NEON[1]} strokeOpacity={i % 4 === 0 ? 0.55 : 0.2} strokeWidth={1.2} transform={`rotate(${i * 7.5})`} />
          ))}
        </Svg>
      </Animated.View>
      <Svg width={size} height={size} viewBox="-120 -120 240 240" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="arc" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={NEON[0]} /><Stop offset="0.5" stopColor={NEON[1]} /><Stop offset="1" stopColor={NEON[2]} />
          </LinearGradient>
        </Defs>
        <Circle r={r} fill="none" stroke="rgba(190,255,150,0.10)" strokeWidth={8} />
        <G transform="rotate(-90)">
          <Circle r={r} fill="none" stroke="url(#arc)" strokeWidth={8} strokeLinecap="round" strokeDasharray={`${Math.max(0.002, st.toGoal) * circ} ${circ}`} />
        </G>
        <Path d={hexPath(0, 0, 64)} fill="rgba(4,14,8,0.92)" stroke={lit ? 'url(#arc)' : 'rgba(190,255,150,0.28)'} strokeWidth={2.2} strokeLinejoin="round" />
        <Path d={hexPath(0, 0, 56)} fill="none" stroke={NEON[1]} strokeOpacity={lit ? 0.35 : 0.12} strokeWidth={1} />
      </Svg>
      <Animated.View style={{ alignItems: 'center', opacity: lit ? 1 : breathe.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }}>
        <Text style={{ fontFamily: F.displayHeavy, fontSize: st.count > 99 ? 46 : 58, lineHeight: 64, color: lit ? C.cyan : C.ink, textShadowColor: lit ? NEON[1] : 'transparent', textShadowRadius: 18 }}>{st.count}</Text>
        <Text style={{ fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 2.4, color: C.mute }}>{st.count === 1 ? 'DAY' : 'DAYS'}</Text>
      </Animated.View>
    </View>
  );
}

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** The last seven days as hex cells joined by a beam of light. */
export function WeekStrip({ st }: { st: StreakInfo }) {
  const pulse = useLoop(1600);
  const cell = 36;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      {st.week.map((d, i) => {
        const next = st.week[i + 1];
        const joined = next && d.mark !== 'off' && next.mark !== 'off';
        const dow = DOW[new Date(`${d.day}T12:00:00`).getDay()];
        return (
          <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            {next ? <View style={{ position: 'absolute', top: cell / 2 - 1, left: '50%', width: '100%', height: 2, backgroundColor: joined ? 'rgba(198,255,58,0.55)' : 'rgba(190,255,150,0.10)' }} /> : null}
            <Animated.View style={d.mark === 'today' ? { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) } : null}>
              <DayCell mark={d.mark} size={cell} />
            </Animated.View>
            <Text style={{ fontFamily: F.bodyBold, fontSize: 11, color: i === 6 ? C.ink : C.faint }}>{i === 6 ? 'Today' : dow}</Text>
          </View>
        );
      })}
    </View>
  );
}

function DayCell({ mark, size }: { mark: DayMark; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <LinearGradient id="dc" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={NEON[0]} /><Stop offset="1" stopColor={NEON[2]} />
        </LinearGradient>
      </Defs>
      {mark === 'lit' ? (
        <G>
          <Path d={hexPath(20, 20, 19)} fill="none" stroke={NEON[1]} strokeOpacity={0.25} strokeWidth={3} />
          <Path d={hexPath(20, 20, 16)} fill="url(#dc)" />
          <Path d="M20 12 L21.3 18.7 L28 20 L21.3 21.3 L20 28 L18.7 21.3 L12 20 L18.7 18.7Z" fill={C.bg} />
        </G>
      ) : mark === 'restored' ? (
        <G>
          <Path d={hexPath(20, 20, 16)} fill="rgba(255,210,122,0.12)" stroke={GRACE} strokeWidth={1.8} />
          <Path d="M14.5 21 A6 6 0 1 0 16.5 15.6 M14.2 13.4 L16.5 15.6 L13.8 17.4" fill="none" stroke={GRACE} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ) : mark === 'today' ? (
        <Path d={hexPath(20, 20, 16)} fill="rgba(198,255,58,0.06)" stroke={NEON[1]} strokeWidth={1.8} strokeDasharray="3 3" />
      ) : (
        <Path d={hexPath(20, 20, 16)} fill="none" stroke="rgba(190,255,150,0.16)" strokeWidth={1.4} />
      )}
    </Svg>
  );
}

/** The streak milestones (3, 7, 21, 40, 100, 365 days) as nodes on a track. */
export function GoalTrack({ st }: { st: StreakInfo }) {
  const reached = STREAK_GOALS.filter((g) => st.count >= g).length;
  const seg = 100 / (STREAK_GOALS.length - 1);
  // Fill the beam to the last mark reached plus the way to the next one.
  const fill = Math.min(100, Math.max(0, (reached - 1 + (reached ? st.toGoal : 0)) * seg));
  return (
    <View style={{ justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: 17, right: 17, height: 2, backgroundColor: 'rgba(190,255,150,0.12)' }}>
        <View style={{ width: `${fill}%`, height: 2, backgroundColor: NEON[1] }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {STREAK_GOALS.map((g) => {
          const hit = st.count >= g;
          const isNext = g === st.goal;
          return (
            <View key={g} style={{ minWidth: 34, height: 26, borderRadius: 13, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: hit || isNext ? NEON[1] : 'rgba(190,255,150,0.18)', backgroundColor: hit ? NEON[1] : C.bg2 }}>
              <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: hit ? C.bg : isNext ? C.cyan : C.faint }}>{g}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
