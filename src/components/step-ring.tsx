import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { STEPS, type StepKey } from '@/content';
import { C, F } from '@/lib/theme';

// A ring split into 7 arcs, one per lesson step.
export function StepRing({ done, size = 64, color = C.cyan, label }: {
  done: Partial<Record<StepKey, true>>; size?: number; color?: string; label?: string;
}) {
  const r = size / 2 - 5;
  const circ = 2 * Math.PI * r;
  const seg = circ / STEPS.length;
  const gap = 4;
  const count = STEPS.filter((x) => done[x.key]).length;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {STEPS.map((st, i) => (
          <Circle
            key={st.key}
            cx={size / 2} cy={size / 2} r={r}
            fill="none"
            stroke={done[st.key] ? color : 'rgba(190,255,150,0.16)'}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${seg - gap} ${circ}`}
            strokeDashoffset={-seg * i}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ))}
      </Svg>
      <Text style={{ fontFamily: F.display, color: C.ink, fontSize: size * 0.24 }}>{label ?? `${count}/${STEPS.length}`}</Text>
    </View>
  );
}
