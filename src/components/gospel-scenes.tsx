import { useEffect, useState, type ReactNode } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { Logo } from '@/components/logo';
import { Burst, Ripples, useEnter, useLoop } from '@/components/tools-ui';
import type { Scene } from '@/content/tools';

const S = 240; // scene box

// One animated picture per gospel slide. Each plays when its slide is active.
export function GospelScene({ scene, color, active }: { scene: Scene; color: string; active: boolean }) {
  return (
    <View style={{ width: S, height: S, alignItems: 'center', justifyContent: 'center' }}>
      {active ? <Glow color={color} /> : null}
      {active ? SCENES[scene](color) : null}
    </View>
  );
}

const SCENES: Record<Scene, (c: string) => ReactNode> = {
  loved: (c) => <Loved c={c} />,
  broken: (c) => <Gap c={c} broken />,
  rescued: (c) => <Gap c={c} />,
  risen: (c) => <Risen c={c} />,
  gift: (c) => <Gift c={c} />,
  respond: (c) => <Door c={c} />,
  pray: (c) => <Flame c={c} />,
  new: (c) => <NewLife c={c} />,
};

function Glow({ color }: { color: string }) {
  const v = useEnter(0, 900);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', opacity: v }}>
      <Svg width={S * 1.4} height={S * 1.4}>
        <Defs>
          <RadialGradient id="sceneglow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={S * 0.7} cy={S * 0.7} r={S * 0.7} fill="url(#sceneglow)" />
      </Svg>
    </Animated.View>
  );
}

const HEART = 'M12 21s-7.5-4.6-9.5-9.3C1 7.9 3.4 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.6 0 6 3.4 4.5 7.2C19.5 16.4 12 21 12 21z';

function Loved({ c }: { c: string }) {
  const beat = useLoop(1400);
  const spin = useLoop(9000, { bounce: false });
  const pop = useEnter(100, 0, true, true);
  return (
    <>
      <Ripples color={c} size={S} />
      <Animated.View style={{ position: 'absolute', width: S * 0.82, height: S * 0.82, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          const r = S * 0.41;
          return <View key={i} style={{ position: 'absolute', left: r + Math.cos(a) * r - 4, top: r + Math.sin(a) * r - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: c, shadowColor: c, shadowOpacity: 1, shadowRadius: 8 }} />;
        })}
      </Animated.View>
      <Animated.View style={{ transform: [{ scale: pop }, { scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
        <Svg width={120} height={120} viewBox="0 0 24 24">
          <Defs>
            <LinearGradient id="heartg" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#fff3c4" />
              <Stop offset="1" stopColor={c} />
            </LinearGradient>
          </Defs>
          <Path d={HEART} fill="url(#heartg)" />
        </Svg>
      </Animated.View>
    </>
  );
}

// Two cliffs. "broken": they crack apart and the light dims. Otherwise a cross drops in and bridges the gap.
function Gap({ c, broken }: { c: string; broken?: boolean }) {
  const split = useEnter(broken ? 500 : 0, broken ? 1100 : 0);
  const drop = useEnter(250, 0, !broken, true);
  const bridge = useEnter(1100, 700, !broken);
  const pulse = useLoop(2200);
  const off = split.interpolate({ inputRange: [0, 1], outputRange: [0, 30] });
  const fixed = useState(() => new Animated.Value(30))[0];
  const gap = broken ? off : fixed;
  const sunOpacity = broken ? split.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) : bridge.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
  const cliff = (flip: boolean) => (
    <Svg width={110} height={120} viewBox="0 0 110 120" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Defs>
        <LinearGradient id={`cliff${flip ? 'r' : 'l'}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1d2b36" />
          <Stop offset="1" stopColor="#05090f" />
        </LinearGradient>
      </Defs>
      <Path d="M0 20 H96 L104 44 L92 62 L106 86 L96 120 H0 Z" fill={`url(#cliff${flip ? 'r' : 'l'})`} stroke="rgba(190,255,150,0.25)" strokeWidth={1.5} />
    </Svg>
  );
  return (
    <View style={{ width: S, height: S, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 24 }}>
      {/* God's light, far side */}
      <Animated.View style={{ position: 'absolute', right: 30, top: 34, opacity: sunOpacity }}>
        <Ripples color={broken ? '#ffd27a' : c} size={70} n={2} ms={2600} />
        <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff6cf', shadowColor: '#ffd27a', shadowOpacity: 1, shadowRadius: 20 }} />
        </View>
      </Animated.View>
      <View style={{ flexDirection: 'row' }}>
        <Animated.View style={{ transform: [{ translateX: Animated.multiply(gap, -1) }] }}>
          {/* you */}
          <View style={{ position: 'absolute', left: 54, top: 4, width: 12, height: 12, borderRadius: 6, backgroundColor: '#eaf7f9', shadowColor: '#eaf7f9', shadowOpacity: 0.9, shadowRadius: 6, zIndex: 2 }} />
          {cliff(false)}
        </Animated.View>
        <Animated.View style={{ transform: [{ translateX: gap }] }}>{cliff(true)}</Animated.View>
      </View>
      {broken ? (
        <Animated.View style={{ position: 'absolute', bottom: 24, opacity: split.interpolate({ inputRange: [0, 0.1, 0.5], outputRange: [0, 1, 0] }) }}>
          <Svg width={20} height={120}><Path d="M10 0 L4 30 L14 55 L6 85 L12 120" stroke="#ff6b81" strokeWidth={2} fill="none" /></Svg>
        </Animated.View>
      ) : (
        <>
          <Animated.View style={{ position: 'absolute', bottom: 121, width: 120, height: 4, borderRadius: 2, backgroundColor: c, shadowColor: c, shadowOpacity: 1, shadowRadius: 12, transform: [{ scaleX: bridge }] }} />
          <Animated.View style={{ position: 'absolute', bottom: 40, transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-200, 0] }) }], opacity: drop }}>
            <Animated.View style={{ opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }}>
              <Svg width={60} height={110} viewBox="0 0 60 110">
                <Path d="M30 4 V106 M8 30 H52" stroke={c} strokeWidth={9} strokeLinecap="round" />
                <Path d="M30 4 V106 M8 30 H52" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
              </Svg>
            </Animated.View>
          </Animated.View>
        </>
      )}
    </View>
  );
}

function Risen({ c }: { c: string }) {
  const spin = useLoop(16000, { bounce: false });
  const rise = useEnter(200, 1400);
  const roll = useEnter(500, 1300);
  return (
    <View style={{ width: S, height: S, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={{ position: 'absolute', top: 6, opacity: rise, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={220} height={220} viewBox="-110 -110 220 220">
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return <Path key={i} d={`M${Math.cos(a) * 46} ${Math.sin(a) * 46} L${Math.cos(a + 0.09) * 108} ${Math.sin(a + 0.09) * 108} L${Math.cos(a - 0.09) * 108} ${Math.sin(a - 0.09) * 108} Z`} fill={c} opacity={0.22} />;
          })}
        </Svg>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', top: 76, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }) }] }}>
        <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: '#fff8dc', shadowColor: c, shadowOpacity: 1, shadowRadius: 30 }} />
      </Animated.View>
      {/* hill with an open tomb */}
      <Svg width={S} height={110} viewBox="0 0 240 110" style={{ position: 'absolute', bottom: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1a2630" />
            <Stop offset="1" stopColor="#03060b" />
          </LinearGradient>
          <RadialGradient id="tomblight" cx="50%" cy="70%" r="60%">
            <Stop offset="0" stopColor="#fff6cf" />
            <Stop offset="1" stopColor={c} stopOpacity={0.5} />
          </RadialGradient>
        </Defs>
        <Path d="M0 40 Q120 -10 240 40 V110 H0 Z" fill="url(#hill)" stroke="rgba(190,255,150,0.2)" />
        <Path d="M92 110 V70 Q120 40 148 70 V110 Z" fill="url(#tomblight)" />
      </Svg>
      <Animated.View style={{ position: 'absolute', bottom: 0, left: 86, transform: [{ translateX: roll.interpolate({ inputRange: [0, 1], outputRange: [0, 78] }) }, { rotate: roll.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '220deg'] }) }] }}>
        <Svg width={68} height={68} viewBox="0 0 68 68">
          <Circle cx={34} cy={34} r={32} fill="#2a3540" stroke="#0c1218" strokeWidth={3} />
          <Path d="M14 30 Q34 20 54 34" stroke="#3b4955" strokeWidth={3} fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}

function Gift({ c }: { c: string }) {
  const float = useLoop(2800);
  const pop = useEnter(100, 0, true, true);
  return (
    <>
      <Ripples color={c} size={S * 0.95} />
      {[[-80, -60, 0], [84, -40, 500], [-70, 70, 900], [78, 74, 300], [0, -100, 1200], [-100, 10, 700]].map(([x, y, d], i) => <Spark key={i} x={x} y={y} delay={d} c={c} />)}
      <Animated.View style={{ transform: [{ scale: pop }, { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [-8, 8] }) }] }}>
        <Svg width={130} height={120} viewBox="0 0 130 120">
          <Defs>
            <LinearGradient id="gem" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="0.5" stopColor={c} />
              <Stop offset="1" stopColor="#2b7cff" />
            </LinearGradient>
          </Defs>
          <Path d="M30 8 H100 L126 40 L65 116 L4 40 Z" fill="url(#gem)" />
          <G stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.5} fill="none">
            <Path d="M4 40 H126 M30 8 L48 40 L65 8 L82 40 L100 8 M48 40 L65 116 L82 40" />
          </G>
        </Svg>
      </Animated.View>
    </>
  );
}
function Spark({ x, y, delay, c }: { x: number; y: number; delay: number; c: string }) {
  const tw = useLoop(1600, { delay });
  return (
    <Animated.View style={{ position: 'absolute', transform: [{ translateX: x }, { translateY: y }, { scale: tw.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.1] }) }], opacity: tw }}>
      <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z" fill={c} /></Svg>
    </Animated.View>
  );
}

function Door({ c }: { c: string }) {
  const open = useEnter(500, 1500);
  const pulse = useLoop(2400);
  const W = 120, H = 180;
  return (
    <View style={{ width: W + 20, height: H + 20, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', opacity: open, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
        <Svg width={S} height={S} viewBox="0 0 240 240">
          {Array.from({ length: 9 }, (_, i) => {
            const a = -Math.PI / 2 + ((i - 4) / 4) * 1.2;
            return <Path key={i} d={`M120 140 L${120 + Math.cos(a - 0.06) * 160} ${140 + Math.sin(a - 0.06) * 160} L${120 + Math.cos(a + 0.06) * 160} ${140 + Math.sin(a + 0.06) * 160} Z`} fill={c} opacity={0.16} />;
          })}
        </Svg>
      </Animated.View>
      <View style={{ width: W, height: H, borderRadius: 10, borderTopLeftRadius: W / 2, borderTopRightRadius: W / 2, overflow: 'hidden', borderWidth: 3, borderColor: c, backgroundColor: '#fff8dc', shadowColor: c, shadowOpacity: 1, shadowRadius: 26 }}>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Animated.View style={{ flex: 1, backgroundColor: '#0d1820', borderRightWidth: 1, borderColor: '#24343f', transform: [{ translateX: open.interpolate({ inputRange: [0, 1], outputRange: [0, -W / 2 + 6] }) }] }} />
          <Animated.View style={{ flex: 1, backgroundColor: '#0d1820', borderLeftWidth: 1, borderColor: '#24343f', transform: [{ translateX: open.interpolate({ inputRange: [0, 1], outputRange: [0, W / 2 - 6] }) }] }} />
        </View>
      </View>
    </View>
  );
}

function Flame({ c }: { c: string }) {
  const breathe = useLoop(3200);
  const flick = useLoop(700);
  return (
    <>
      <Ripples color={c} size={S} ms={4200} />
      <Animated.View style={{ transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.08] }) }, { rotate: flick.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) }] }}>
        <Svg width={110} height={140} viewBox="0 0 110 140">
          <Defs>
            <LinearGradient id="flame" x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor="#ff6a2b" />
              <Stop offset="0.55" stopColor={c} />
              <Stop offset="1" stopColor="#fff3c4" />
            </LinearGradient>
          </Defs>
          <Path d="M55 4 C66 34 98 52 98 90 C98 118 78 136 55 136 C32 136 12 118 12 90 C12 66 30 54 36 34 C42 52 48 58 54 60 C52 40 50 22 55 4 Z" fill="url(#flame)" />
          <Path d="M55 70 C62 86 76 94 76 110 C76 124 66 132 55 132 C44 132 34 124 34 110 C34 96 48 90 55 70 Z" fill="#fff8dc" opacity={0.85} />
        </Svg>
      </Animated.View>
    </>
  );
}

function NewLife({ c }: { c: string }) {
  const pop = useEnter(150, 0, true, true);
  const [fire, setFire] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setFire((f) => f + 1), 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <>
      <Ripples color={c} size={S} />
      <Burst fire={fire} color={c} size={S} count={18} />
      <Burst fire={fire} color="#ffd27a" size={S * 0.7} count={10} />
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <View style={{ width: 128, height: 128, alignItems: 'center', justifyContent: 'center', borderRadius: 64, backgroundColor: 'rgba(1,2,6,0.7)', shadowColor: c, shadowOpacity: 0.9, shadowRadius: 30 }}>
          <Logo size={104} />
        </View>
      </Animated.View>
    </>
  );
}

