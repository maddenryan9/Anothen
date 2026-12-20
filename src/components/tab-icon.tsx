import Svg, { Circle, Path } from 'react-native-svg';

export function TabIcon({ name, color, size = 24 }: { name: string; color: string; size?: number }) {
  const p = { stroke: color, strokeWidth: 1.9, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'today' && (<><Circle cx="12" cy="12" r="4" {...p} /><Path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" {...p} /></>)}
      {name === 'journey' && <Path d="M3 20l6-14 4 8 3-5 5 11z" {...p} />}
      {name === 'community' && (<><Path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" {...p} /><Path d="M19 9h1a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2v2.5L17 18h-4" {...p} /></>)}
      {name === 'tools' && (<><Path d="M4 4h6v6H4zM4 14h6v6H4zM14 14h6v6h-6z" {...p} /><Path d="M17 3.5v7M13.5 7h7" {...p} /></>)}
      {name === 'me' && (<><Circle cx="12" cy="8" r="4" {...p} /><Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" {...p} /></>)}
    </Svg>
  );
}
