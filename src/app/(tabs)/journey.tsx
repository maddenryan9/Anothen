import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HoloMap, type Label, type MapHandle } from '@/components/holo-map';
import { StepRing } from '@/components/step-ring';
import { Button, Eyebrow, Glass, P } from '@/components/ui';
import { LESSONS, LESSON_BY_ID, STAGES, STEPS, cap, type Lesson } from '@/content';
import { tap } from '@/lib/feel';
import { currentLesson, isDone, lessonOpen, lightLevel, nextStep, stageOpen, stepsDone, useStore } from '@/lib/store';
import { badgeFor } from '@/lib/badges';
import { C, F, MAX_W, STAGE_LOOK } from '@/lib/theme';

// The holographic mountain: the Garden at the base, then the Vineyard, the
// Ridge, the Summit and the Beacon at the very top. Drag to turn it, pinch
// or use +/- to zoom, tap a lesson to preview it.

export default function Journey() {
  const { state } = useStore();
  const [peek, setPeek] = useState<Lesson | null>(null);
  const [labels, setLabels] = useState<Label[]>([]);
  const [focusStage, setFocusStage] = useState(0);
  const map = useRef<MapHandle>(null);
  const cur = currentLesson(state);
  const curIdx = LESSONS.findIndex((l) => l.id === cur.id);
  const allDone = isDone(state, cur.id);
  const light = lightLevel(state);
  const look = STAGE_LOOK[cur.stage];

  const mapState = useMemo(() => ({
    done: LESSONS.map((l) => isDone(state, l.id)),
    current: allDone ? LESSONS.length - 1 : curIdx,
    stageOpen: STAGES.map((s) => stageOpen(state, s.id)),
    light,
  }), [state, curIdx, allDone, light]);

  const onTapNode = useCallback((i: number) => { tap(); setPeek(LESSONS[i]); }, []);
  const onLabels = useCallback((ls: Label[], fs: number) => {
    setLabels(ls);
    setFocusStage(fs);
  }, []);

  const fs = STAGES[Math.max(0, Math.min(STAGES.length - 1, focusStage))];
  const fsOpen = stageOpen(state, fs.id);
  const fsPrev = STAGES[STAGES.indexOf(fs) - 1];

  return (
    <View style={{ flex: 1, backgroundColor: '#010206' }}>
      <HoloMap state={mapState} onTapNode={onTapNode} onLabels={onLabels} handle={map} />

      {/* lesson labels that follow the mountain as it turns */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        {labels.map((lb) => {
          const l = LESSONS[lb.i];
          const done = mapState.done[lb.i];
          const here = lb.i === mapState.current && !allDone;
          const open = lessonOpen(state, l);
          const sl = STAGE_LOOK[l.stage];
          if (!lb.front && !here) return null;
          return (
            <View key={l.id} style={{ position: 'absolute', left: lb.x + 16, top: lb.y - 18, opacity: lb.front ? 1 : 0.45, maxWidth: 150 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: here ? 15 : 13, color: open || done ? C.ink : C.faint, textShadowColor: '#000', textShadowRadius: 6 }}>{l.title}</Text>
              <Text style={{ fontFamily: F.bodySemi, fontSize: 11, color: here ? sl.color : l.milestone || l.finale ? C.gold : C.mute, textShadowColor: '#000', textShadowRadius: 6 }}>
                {here ? 'You are here' : done ? 'Complete' : l.milestone ? 'Milestone' : l.finale ? 'Stage finale' : open ? `Lesson ${l.num}` : 'Locked'}
              </Text>
            </View>
          );
        })}
      </View>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <View pointerEvents="box-none" style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Eyebrow color={look.color}>Your climb</Eyebrow>
            <Text style={{ fontFamily: F.bodyBold, color: C.gold, fontSize: 12 }}>✦ Light {Math.round(light * 100)}%</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            {STAGES.map((s, si) => {
              const open = stageOpen(state, s.id);
              const sl = STAGE_LOOK[s.id];
              const on = si === focusStage;
              return (
                <Pressable key={s.id} onPress={() => { tap(); map.current?.flyToStage(si); }}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 999, borderWidth: 1, opacity: open ? 1 : 0.6, borderColor: on ? sl.color : C.line, backgroundColor: on ? `rgba(${sl.rgb},0.14)` : 'rgba(4,10,18,0.7)' }}>
                  <Text numberOfLines={1} style={{ fontFamily: F.bodyBold, fontSize: 11, color: open ? sl.color : C.faint }}>{s.land.replace('The ', '')}</Text>
                </Pressable>
              );
            })}
          </View>
          <View pointerEvents="none" style={{ marginTop: 14 }}>
            <Text style={{ fontFamily: F.displayHeavy, fontSize: 22, color: STAGE_LOOK[fs.id].color, textShadowColor: '#000', textShadowRadius: 8 }}>{fs.land}</Text>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: C.mute }}>{fs.name} · {fs.when}</Text>
            {!fsOpen && fsPrev ? (
              <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: C.mute, marginTop: 2 }}>☁ Fog clears after {LESSON_BY_ID[fsPrev.lessons.at(-1) ?? '']?.title}</Text>
            ) : null}
          </View>
        </View>
      </SafeAreaView>

      {/* zoom and find me */}
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 14, bottom: 120, gap: 8, alignItems: 'flex-end' }}>
        <MapBtn label="+" onPress={() => map.current?.zoom(-0.45)} />
        <MapBtn label="−" onPress={() => map.current?.zoom(0.6)} />
        <Pressable onPress={() => { tap(); map.current?.overview(); }}
          style={{ paddingHorizontal: 14, height: 40, borderRadius: 20, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(190,255,150,0.25)', backgroundColor: 'rgba(4,10,18,0.8)' }}>
          <Text style={{ fontFamily: F.bodyBold, fontSize: 13, color: C.ink }}>⛰ Whole mountain</Text>
        </Pressable>
        <Pressable onPress={() => { tap(); map.current?.findMe(); }}
          style={{ paddingHorizontal: 14, height: 40, borderRadius: 20, justifyContent: 'center', borderWidth: 1, borderColor: look.color, backgroundColor: `rgba(${look.rgb},0.16)` }}>
          <Text style={{ fontFamily: F.bodyBold, fontSize: 13, color: look.color }}>◎ Find me</Text>
        </Pressable>
      </View>

      <Peek lesson={peek} onClose={() => setPeek(null)} />
    </View>
  );
}

function MapBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityLabel={label === '+' ? 'Zoom in' : 'Zoom out'}
      style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(4,10,18,0.8)' }}>
      <Text style={{ fontFamily: F.bodyBold, fontSize: 20, color: C.ink }}>{label}</Text>
    </Pressable>
  );
}

// Preview card shown when a lesson on the map is tapped.
function Peek({ lesson: l, onClose }: { lesson: Lesson | null; onClose: () => void }) {
  const { state, progressOf } = useStore();
  if (!l) return null;
  const sl = STAGE_LOOK[l.stage];
  const done = isDone(state, l.id);
  const open = lessonOpen(state, l);
  const n = stepsDone(state, l.id);
  const stage = STAGES.find((s) => s.id === l.stage)!;
  const prevStage = STAGES[STAGES.indexOf(stage) - 1];
  const lockReason = !stageOpen(state, l.stage) && prevStage
    ? `Opens when you finish ${prevStage.land}.`
    : `Finish ${currentLesson(state).title} first.`;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', padding: 14, paddingBottom: 28 }}>
          <Glass accent={l.milestone || l.finale ? C.gold : sl.color} style={{ backgroundColor: 'rgba(4,10,18,0.97)', gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <StepRing done={done ? Object.fromEntries(STEPS.map((x) => [x.key, true])) : progressOf(l.id).steps} color={sl.color} size={60} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.bodyBold, fontSize: 11, letterSpacing: 1.3, color: sl.color }}>
                  {stage.land.toUpperCase()} · LESSON {l.num}{l.milestone ? ' · MILESTONE' : l.finale ? ' · STAGE FINALE' : ''}
                </Text>
                <Text style={{ fontFamily: F.displayHeavy, fontSize: 24, color: C.ink }}>{l.title}</Text>
              </View>
            </View>
            <P muted style={{ fontSize: 15 }}>{l.bigIdea}</P>
            {badgeFor(l.id) ? <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: C.cyan }}>Badge: {badgeFor(l.id)!.name}{badgeFor(l.id)!.ref ? ` (${badgeFor(l.id)!.ref})` : ''}</Text> : null}
            {open ? (
              <Button
                kind={done ? 'ghost' : 'primary'}
                title={done ? 'Review this lesson' : n ? `Continue · step ${n + 1} of ${STEPS.length}` : 'Start lesson'}
                onPress={() => { onClose(); router.push({ pathname: '/lesson/[id]', params: { id: l.id, step: done ? 'watch' : nextStep(state, l) } }); }}
              />
            ) : (
              <P muted style={{ fontSize: 14 }}>🔒 {lockReason} {cap(stage.goal)}</P>
            )}
          </Glass>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
