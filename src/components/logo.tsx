import { useId } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

// The Anothen mark (master art in assets/brand): a gradient hexagon with a white
// mountain "A" and a cross cut through it.
const HEX = 'M256 52 L433 154 V358 L256 460 L79 358 V154 Z';
const PEAK = 'M256 132 L358 366 H154 Z';
const CROSS = 'M245 182 H267 V372 H245 Z M206 254 H306 V276 H206 Z';

export function Logo({ size = 48 }: { size?: number }) {
  // Unique gradient id: on web, a hidden screen's duplicate ids would break the gradient.
  const g = `lg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Defs>
        {/* one gradient across the whole mark, so the cross reads as a cut-out */}
        <LinearGradient id={g} gradientUnits="userSpaceOnUse" x1="61" y1="34" x2="451" y2="478">
          <Stop offset="0" stopColor="#00e5ff" />
          <Stop offset="1" stopColor="#7b3dff" />
        </LinearGradient>
      </Defs>
      <Path d={HEX} fill={`url(#${g})`} stroke={`url(#${g})`} strokeWidth={36} strokeLinejoin="round" />
      <Path d={PEAK} fill="#fff" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
      <Path d={CROSS} fill={`url(#${g})`} />
    </Svg>
  );
}
