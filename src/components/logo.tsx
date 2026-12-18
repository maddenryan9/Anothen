import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

// Neon hexagon with an "A" whose crossbar and center stem form a cross,
// a spark at the top and a soft light cone from above.
export function Logo({ size = 48 }: { size?: number }) {
  // Unique gradient ids: on web, a hidden screen's duplicate ids would break the gradient.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = `lg${uid}`, gb = `lgb${uid}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#00f0ff" />
          <Stop offset="0.55" stopColor="#8f3bff" />
          <Stop offset="1" stopColor="#ff2bd6" />
        </LinearGradient>
        <LinearGradient id={gb} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fff6dc" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#00f0ff" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d="M24 6L12 40H36Z" fill={`url(#${gb})`} opacity={0.35} />
      <G fill="none" stroke={`url(#${g})`} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M24 3L42.2 13.5V34.5L24 45L5.8 34.5V13.5Z" strokeWidth={7} opacity={0.18} />
        <Path d="M24 3L42.2 13.5V34.5L24 45L5.8 34.5V13.5Z" strokeWidth={2} />
        <Path d="M13.5 37L24 12L34.5 37M24 12V35M15.5 22H32.5" strokeWidth={7.5} opacity={0.2} />
        <Path d="M13.5 37L24 12L34.5 37M24 12V35M15.5 22H32.5" strokeWidth={3.2} />
      </G>
      <Path d="M24 2.2l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#fff6dc" />
    </Svg>
  );
}
