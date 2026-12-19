import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

// The Anothen mark (master art in assets/brand): one gradient line forms the
// hexagon, the mountain "A" and the cross. The A's legs meet the frame and the
// cross stem runs down to the bottom corner. The peak of the A is snow white.
const HEX = 'M256 52 L433 154 V358 L256 460 L79 358 V154 Z';
const LEGS = 'M152.9 400.6 L256 136 L359.1 400.6';
const CROSS = 'M256 136 V460 M207 262 H305';

export function Logo({ size = 48 }: { size?: number }) {
  // Unique gradient id: on web, a hidden screen's duplicate ids would break the gradient.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = `lg${uid}`, snow = `sn${uid}`;
  const w = size < 40 ? 34 : 24;
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Defs>
        <LinearGradient id={g} gradientUnits="userSpaceOnUse" x1="70" y1="40" x2="442" y2="472">
          <Stop offset="0" stopColor="#f2ff3d" />
          <Stop offset="0.5" stopColor="#a8ff3e" />
          <Stop offset="1" stopColor="#22f59a" />
        </LinearGradient>
        {/* white snowcap on the peak of the A, fading into the neon by the crossbar */}
        <LinearGradient id={snow} gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2="285">
          <Stop offset="0" stopColor="#fff" />
          <Stop offset="0.5" stopColor="#fff" />
          <Stop offset="1" stopColor="#fff" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {/* thicker line at small sizes so it stays crisp in the tab bar and header */}
      <G fill="none" stroke={`url(#${g})`} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
        <Path d={HEX} />
        <Path d={LEGS} />
        <Path d={CROSS} />
      </G>
      <G fill="none" stroke={`url(#${snow})`} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
        <Path d={LEGS} />
        <Path d="M256 136 V300" />
      </G>
    </Svg>
  );
}
