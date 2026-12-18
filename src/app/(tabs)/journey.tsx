import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Eyebrow, Glass, H1, P, Screen } from '@/components/ui';
import { LESSON_BY_ID, STAGES, cap, type Lesson } from '@/content';
import { tap } from '@/lib/feel';
import { currentLesson, isDone, lessonOpen, lightLevel, stageOpen, stepsDone, useStore } from '@/lib/store';
import { C, F, STAGE_LOOK } from '@/lib/theme';

const ROW = 104;
const NODE = 62;

export default function Journey() {
  const { state } = useStore();
  const [w, setW] = useState(360);
  const cur = currentLesson(state);
  const light = lightLevel(state);
  const look = STAGE_LOOK[cur.stage];

  return (
    <Screen glow={look.glow} light={light}>
      <Eyebrow color={look.color}>Your journey · Light {Math.round(light * 100)}%</Eyebrow>
      <H1 style={{ marginTop: 6 }}>From the Garden to the Road</H1>
      <P muted style={{ marginTop: 6, marginBottom: 18 }}>The map grows brighter as you grow. Each stage opens when you finish the one before it.</P>

      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: 26 }}>
        {STAGES.map((st) => {
          const sl = STAGE_LOOK[st.id];
          const open = stageOpen(state, st.id);
          const lessons = st.lessons.map((id) => LESSON_BY_ID[id]);
          const done = lessons.filter((l) => isDone(state, l.id)).length;
          const pts = lessons.map((_, i) => ({ x: w / 2 + Math.sin(i * 1.25) * (w / 2 - NODE), y: i * ROW + NODE / 2 + 8 }));
          const h = lessons.length * ROW;
          let d = `M${pts[0].x} ${pts[0].y}`;
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i];
            const my = (a.y + b.y) / 2;
            d += ` C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}`;
          }
          return (
            <View key={st.id} style={{ opacity: open ? 1 : 0.45 }}>
              <Glass accent={`rgba(${sl.rgb},0.4)`} style={{ marginBottom: 14, gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: F.displayHeavy, color: sl.color, fontSize: 20 }}>{st.land}</Text>
                  <Text style={{ fontFamily: F.bodyBold, color: C.mute }}>{open ? `${done}/${lessons.length}` : '🔒 Locked'}</Text>
                </View>
                <Text style={{ fontFamily: F.bodySemi, color: C.ink }}>{st.name} · {st.when}</Text>
                <P muted style={{ fontSize: 14 }}>{cap(st.goal)} Stage verse: {st.verse}.</P>
              </Glass>
              <View style={{ height: h }}>
                <Svg width={w} height={h} style={{ position: 'absolute' }}>
                  <Path d={d} stroke={`rgba(${sl.rgb},0.18)`} strokeWidth={10} fill="none" strokeLinecap="round" />
                  <Path d={d} stroke={`rgba(${sl.rgb},${open ? 0.7 : 0.3})`} strokeWidth={2} strokeDasharray="2 8" fill="none" strokeLinecap="round" />
                </Svg>
                {lessons.map((l, i) => (
                  <Node key={l.id} lesson={l} x={pts[i].x} y={pts[i].y} leftSide={pts[i].x > w / 2} />
                ))}
              </View>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

function Node({ lesson: l, x, y, leftSide }: { lesson: Lesson; x: number; y: number; leftSide: boolean }) {
  const { state } = useStore();
  const sl = STAGE_LOOK[l.stage];
  const done = isDone(state, l.id);
  const open = lessonOpen(state, l);
  const isCur = currentLesson(state).id === l.id && !done;
  const special = l.milestone || l.finale;
  const ring = special ? C.gold : sl.color;
  const size = special ? NODE + 8 : NODE;
  return (
    <Pressable
      disabled={!open}
      onPress={() => { tap(); router.push({ pathname: '/lesson/[id]', params: { id: l.id } }); }}
      style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }}
      accessibilityLabel={`${l.title}${done ? ', done' : open ? '' : ', locked'}`}>
      <View style={{
        flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        borderWidth: isCur ? 3 : 2, borderColor: open ? ring : 'rgba(120,200,255,0.2)',
        backgroundColor: done ? `rgba(${sl.rgb},0.85)` : isCur ? `rgba(${sl.rgb},0.18)` : 'rgba(4,10,18,0.9)',
        shadowColor: ring, shadowOpacity: done || isCur ? 0.9 : 0, shadowRadius: isCur ? 22 : 12, elevation: isCur ? 10 : 0,
      }}>
        <Text style={{ fontFamily: F.displayHeavy, fontSize: 18, color: done ? C.bg : open ? C.ink : C.faint }}>
          {done ? '✓' : open ? (special ? '★' : String(l.num)) : '·'}
        </Text>
      </View>
      <View style={{ position: 'absolute', top: size / 2 - 18, width: 150, ...(leftSide ? { right: size + 10 } : { left: size + 10 }) }}>
        <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 15, color: open ? C.ink : C.faint, textAlign: leftSide ? 'right' : 'left' }}>{l.title}</Text>
        <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: special ? C.gold : C.mute, textAlign: leftSide ? 'right' : 'left' }}>
          {done ? 'Complete' : isCur ? `${stepsDone(state, l.id)}/7 steps` : l.milestone ? 'Milestone' : l.finale ? 'Stage finale' : `Lesson ${l.num}`}
        </Text>
      </View>
    </Pressable>
  );
}
