import { useEffect, useId, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { Burst, ND, useLoop } from '@/components/tools-ui';
import type { Badge } from '@/lib/badges';
import { C, F } from '@/lib/theme';

// Brand gradient from the logo.
export const NEON = ['#f2ff3d', '#a8ff3e', '#22f59a'] as const;

// Pointy-top hexagon around (cx, cy).
export function hexPath(cx: number, cy: number, r: number) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join('L')}Z`;
}

/** A hexagonal neon medal. Locked badges show as a dim outline with their lesson number. */
export function BadgeMedal({ badge, size = 96, locked = false }: { badge: Badge; size?: number; locked?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = `g${id}`, core = `c${id}`, sheen = `s${id}`;
  const W = 120, H = 132, cx = 60, cy = 64;
  const mono = badge.mark.length > 1;
  return (
    <Svg width={size} height={(size * H) / W} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <LinearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={NEON[0]} />
          <Stop offset="0.5" stopColor={NEON[1]} />
          <Stop offset="1" stopColor={NEON[2]} />
        </LinearGradient>
        <RadialGradient id={core} cx="50%" cy="38%" r="65%">
          <Stop offset="0" stopColor="#1d3d10" />
          <Stop offset="0.6" stopColor="#07140a" />
          <Stop offset="1" stopColor="#020604" />
        </RadialGradient>
        <LinearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {locked ? (
        <G>
          <Path d={hexPath(cx, cy, 54)} fill="rgba(190,255,150,0.03)" stroke="rgba(190,255,150,0.18)" strokeWidth={2} strokeDasharray="4 5" />
          <Path d={hexPath(cx, cy, 42)} fill="none" stroke="rgba(190,255,150,0.10)" strokeWidth={1.5} />
          <SvgText x={cx} y={cy + 9} fontSize={26} fontFamily={F.display} fill="rgba(190,255,150,0.28)" textAnchor="middle">{String(badge.num)}</SvgText>
        </G>
      ) : (
        <G>
          {/* halo */}
          <Path d={hexPath(cx, cy, 58)} fill="none" stroke={NEON[1]} strokeOpacity={0.10} strokeWidth={8} />
          <Path d={hexPath(cx, cy, 56)} fill="none" stroke={NEON[1]} strokeOpacity={0.18} strokeWidth={4} />
          {/* frame */}
          <Path d={hexPath(cx, cy, 53)} fill={`url(#${core})`} stroke={`url(#${g})`} strokeWidth={3.2} strokeLinejoin="round" />
          <Path d={hexPath(cx, cy, 43)} fill="none" stroke={`url(#${g})`} strokeOpacity={0.55} strokeWidth={1.2} />
          {/* engraved dial */}
          <Circle cx={cx} cy={cy} r={33} fill="none" stroke={NEON[1]} strokeOpacity={0.45} strokeWidth={2} strokeDasharray="1.2 5.6" />
          {/* corner nodes */}
          {Array.from({ length: 6 }, (_, i) => {
            const a = (Math.PI / 3) * i - Math.PI / 2;
            return <Circle key={i} cx={cx + 48 * Math.cos(a)} cy={cy + 48 * Math.sin(a)} r={1.8} fill={NEON[i % 3]} />;
          })}
          {/* spark on top */}
          <Path d={`M${cx} 2 L${cx + 2.4} 7.6 L${cx + 8} 10 L${cx + 2.4} 12.4 L${cx} 18 L${cx - 2.4} 12.4 L${cx - 8} 10 L${cx - 2.4} 7.6Z`} fill={NEON[0]} />
          <SvgText x={cx} y={cy + (mono ? 10 : 12)} fontSize={mono ? 28 : 34} fontFamily={F.displayHeavy} fill={`url(#${g})`} textAnchor="middle" letterSpacing={mono ? 1 : 0}>{badge.mark}</SvgText>
          {/* glass sheen on the upper half */}
          <Path d={hexPath(cx, cy, 51)} fill={`url(#${sheen})`} />
        </G>
      )}
    </Svg>
  );
}

/** The moment a badge is earned: the medal springs in, light rays turn behind it and sparks fly. */
export function BadgeReveal({ badge, size = 150 }: { badge: Badge; size?: number }) {
  const enter = useState(() => new Animated.Value(0))[0];
  const spin = useLoop(14000, { bounce: false });
  const glow = useLoop(2600);
  const [fire, setFire] = useState(0);
  useEffect(() => {
    const a = Animated.spring(enter, { toValue: 1, friction: 5, tension: 50, useNativeDriver: ND });
    const t = setTimeout(() => { a.start(); setFire(1); }, 150);
    return () => { clearTimeout(t); a.stop(); };
  }, [enter]);
  const box = size * 1.9;
  return (
    <View style={{ width: box, height: box * 0.86, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.9] }), transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={box} height={box} viewBox="-100 -100 200 200">
          <Defs>
            <RadialGradient id="ray" cx="50%" cy="50%" r="50%">
              <Stop offset="0.15" stopColor={NEON[1]} stopOpacity="0.55" />
              <Stop offset="1" stopColor={NEON[1]} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          {Array.from({ length: 12 }, (_, i) => (
            <Path key={i} d="M0 0 L-7 -98 L7 -98Z" fill="url(#ray)" transform={`rotate(${i * 30})`} />
          ))}
          <Circle r={62} fill="none" stroke={NEON[2]} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="2 6" />
          <Circle r={78} fill="none" stroke={NEON[0]} strokeOpacity={0.18} strokeWidth={1} />
        </Svg>
      </Animated.View>
      <Burst fire={fire} color={NEON[0]} size={box * 0.9} count={18} />
      <Animated.View style={{
        opacity: enter.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
        transform: [
          { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
          { rotateY: enter.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '0deg'] }) },
        ],
      }}>
        <BadgeMedal badge={badge} size={size} />
      </Animated.View>
    </View>
  );
}

/** Medal with its name and verse, for the collection grid. */
export function BadgeTile({ badge, locked, width }: { badge: Badge; locked: boolean; width: number }) {
  return (
    <View style={{ width, alignItems: 'center', gap: 6 }} accessibilityLabel={locked ? `Locked badge, lesson ${badge.num}` : `${badge.name} badge, ${badge.ref}`}>
      <BadgeMedal badge={badge} size={width * 0.78} locked={locked} />
      <Text numberOfLines={2} style={{ fontFamily: F.bodyBold, fontSize: 12, lineHeight: 15, textAlign: 'center', color: locked ? C.faint : C.ink }}>{locked ? `Lesson ${badge.num}` : badge.name}</Text>
      {!locked && badge.ref ? <Text style={{ fontFamily: F.body, fontSize: 11, color: C.mute, marginTop: -4 }}>{badge.ref}</Text> : null}
    </View>
  );
}

