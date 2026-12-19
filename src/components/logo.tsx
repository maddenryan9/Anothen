import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

// The Anothen mark (master art in assets/brand): one gradient line forms the
// hexagon, the mountain "A" and the cross. The A's legs meet the frame and the
// cross stem runs down to the bottom corner. The cross is white so it pops.
const HEX = 'M256 52 L433 154 V358 L256 460 L79 358 V154 Z';
const LEGS = 'M152.9 400.6 L256 136 L359.1 400.6';
const CROSS = 'M256 136 V460 M207 262 H305';

export function Logo({ size = 48 }: { size?: number }) {
  // Unique gradient id: on web, a hidden screen's duplicate ids would break the gradient.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = `lg${uid}`, sv = `sv${uid}`, sh = `sh${uid}`;
  const w = size < 40 ? 34 : 24;
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Defs>
        <LinearGradient id={g} gradientUnits="userSpaceOnUse" x1="70" y1="40" x2="442" y2="472">
          <Stop offset="0" stopColor="#f2ff3d" />
          <Stop offset="0.5" stopColor="#a8ff3e" />
          <Stop offset="1" stopColor="#22f59a" />
        </LinearGradient>
        {/* the cross is white and its ends fade into the neon where it meets the A and the frame */}
        <LinearGradient id={sv} gradientUnits="userSpaceOnUse" x1="0" y1="136" x2="0" y2="460">
          <Stop offset="0" stopColor="#fff" stopOpacity="0" />
          <Stop offset="0.14" stopColor="#fff" />
          <Stop offset="0.72" stopColor="#fff" />
          <Stop offset="1" stopColor="#fff" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id={sh} gradientUnits="userSpaceOnUse" x1="207" y1="0" x2="305" y2="0">
          <Stop offset="0" stopColor="#fff" stopOpacity="0" />
          <Stop offset="0.18" stopColor="#fff" />
          <Stop offset="0.82" stopColor="#fff" />
          <Stop offset="1" stopColor="#fff" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {/* thicker line at small sizes so it stays crisp in the tab bar and header */}
      <G fill="none" stroke={`url(#${g})`} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
        <Path d={HEX} />
        <Path d={LEGS} />
        <Path d={CROSS} />
      </G>
      <G fill="none" strokeWidth={w} strokeLinecap="round">
        <Path d="M256 136 V460" stroke={`url(#${sv})`} />
        <Path d="M207 262 H305" stroke={`url(#${sh})`} />
        <Path d="M256 250 V274" stroke="#fff" />
      </G>
    </Svg>
  );
}
