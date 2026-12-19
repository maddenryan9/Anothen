import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

// The Anothen mark (master art in assets/brand): a neon hexagon around an "A"
// shaped like a snow-capped mountain, with a cross standing in it and the
// beacon star at the peak.
const HEX = 'M256 34 L448 145 V367 L256 478 L64 367 V145 Z';
const HEX_IN = 'M256 62 L424 159 V353 L256 450 L88 353 V159 Z';
const A = 'M256 112 L380 396 H318 L256 236 L194 396 H132 Z';
const SNOW = 'M256 112 L298 208 L276 196 L256 214 L236 196 L214 208 Z';
const CROSS = 'M245 158 H267 V390 H245 Z M194 244 H318 V266 H194 Z';
const STAR = 'M256 58 L263 79 L284 86 L263 93 L256 114 L249 93 L228 86 L249 79 Z';

export function Logo({ size = 48 }: { size?: number }) {
  // Unique gradient ids: on web, a hidden screen's duplicate ids would break the gradient.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const rim = `rim${uid}`, peak = `pk${uid}`, cross = `cr${uid}`, beam = `bm${uid}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Defs>
        <LinearGradient id={rim} x1="0.1" y1="0" x2="0.9" y2="1">
          <Stop offset="0" stopColor="#00f0ff" />
          <Stop offset="0.55" stopColor="#8f3bff" />
          <Stop offset="1" stopColor="#ff2bd6" />
        </LinearGradient>
        <LinearGradient id={peak} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7ef6ff" />
          <Stop offset="0.6" stopColor="#3a7bff" />
          <Stop offset="1" stopColor="#7a3dff" />
        </LinearGradient>
        <LinearGradient id={cross} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fffaf0" />
          <Stop offset="1" stopColor="#ffd27a" />
        </LinearGradient>
        <LinearGradient id={beam} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fff1c9" stopOpacity="0.4" />
          <Stop offset="1" stopColor="#fff1c9" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d="M256 96 L396 420 H116 Z" fill={`url(#${beam})`} />
      <G fill="none" stroke={`url(#${rim})`} strokeLinejoin="round">
        <Path d={HEX} strokeWidth={34} opacity={0.18} />
        <Path d={HEX} strokeWidth={14} />
        <Path d={HEX_IN} strokeWidth={3} opacity={0.55} />
      </G>
      <Path d={A} fill={`url(#${peak})`} />
      <Path d={SNOW} fill="#eafcff" opacity={0.92} />
      <Path d={CROSS} fill="#ffd27a" opacity={0.35} stroke="#ffd27a" strokeWidth={10} strokeLinejoin="round" />
      <Path d={CROSS} fill={`url(#${cross})`} />
      <Path d={STAR} fill="#fffaf0" />
    </Svg>
  );
}
