import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MountainMap, type MapHandle, type MapView } from '@/components/mountain-map';
import { StepRing } from '@/components/step-ring';
import { Button, Glass, P } from '@/components/ui';
import { LESSONS, LESSON_BY_ID, STAGES, STEPS, cap, type Lesson } from '@/content';
import { badgeFor } from '@/lib/badges';
import { tap } from '@/lib/feel';
import { currentLesson, isDone, lessonOpen, nextStep, stageOpen, stepsDone, useStore } from '@/lib/store';
import { C, F, MAX_W, STAGE_LOOK } from '@/lib/theme';

// The mountain: the Garden at the shore, then the Vineyard, the Ridge, the
// Summit and the Beacon at the very top. It opens on where you are. Drag to
// look around, pinch to zoom, tap a checkpoint to preview its lesson.

const PIN_W = 180;

export default function Journey() {
  const { state } = useStore();
  const focused = useIsFocused();
  const [peek, setPeek] = useState<Lesson | null>(null);
  const cur = currentLesson(state);
  const curIdx = LESSONS.findIndex((l) => l.id === cur.id);
  const [view, setView] = useState<MapView>({ stage: STAGES.findIndex((s) => s.id === cur.stage), near: true, home: true });
  const map = useRef<MapHandle>(null);
  const [pin] = useState(() => new Animated.ValueXY({ x: -999, y: -999 }));
  const [pinOpacity] = useState(() => new Animated.Value(0));

  // Only a finished lesson changes the mountain, not every step inside one.
  const doneKey = LESSONS.map((l) => (isDone(state, l.id) ? 1 : 0)).join('');
  const progress = useMemo(() => {
    const done = [...doneKey].map((x) => x === '1');
    const isOpen = (si: number) => si === 0 || STAGES[si - 1].lessons.every((id) => done[LESSONS.findIndex((l) => l.id === id)]);
    return { done, current: curIdx, stageOpen: STAGES.map((_, si) => isOpen(si)) };
  }, [doneKey, curIdx]);

  const openLesson = useCallback((i: number) => { tap(); map.current?.flyToLesson(i); setPeek(LESSONS[i]); }, []);

  const fs = STAGES[view.stage];
  const fsOpen = stageOpen(state, fs.id);
  const fsPrev = STAGES[view.stage - 1];
  const fsDone = fs.lessons.filter((id) => isDone(state, id)).length;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <MountainMap progress={progress} active={focused} sheet={!!peek} onTapLesson={openLesson} onView={setView} pin={pin} pinOpacity={pinOpacity} handle={map} />

      {/* the one label on the map: where you are */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -PIN_W / 2, top: 34, width: PIN_W, alignItems: 'center', opacity: pinOpacity, transform: pin.getTranslateTransform() }}>
        <View style={{ backgroundColor: 'rgba(4,16,30,0.82)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center' }}>
          <Text style={{ fontFamily: F.bodyBold, fontSize: 11, color: C.cyan }}>You are here</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 14, color: '#fff' }}>{cur.title}</Text>
        </View>
      </Animated.View>

      <LinearGradient pointerEvents="none" colors={['rgba(1,2,6,0.72)', 'rgba(1,2,6,0.36)', 'rgba(1,2,6,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 210 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(1,2,6,0)', 'rgba(1,2,6,0.7)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 260 }} />
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <View pointerEvents="box-none" style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {STAGES.map((s, si) => {
              const on = si === view.stage;
              const open = stageOpen(state, s.id);
              return (
                <Pressable key={s.id} onPress={() => { tap(); map.current?.flyToStage(si); }} accessibilityRole="button" accessibilityLabel={`${s.land}${open ? '' : ', not open yet'}`}
                  hitSlop={{ top: 8, bottom: 8 }}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 999, backgroundColor: on ? STAGE_LOOK[s.id].color : 'rgba(4,16,30,0.55)' }}>
                  <Text numberOfLines={1} style={{ fontFamily: F.bodyBold, fontSize: 11.5, color: on ? '#06203a' : open ? '#fff' : 'rgba(255,255,255,0.72)' }}>{s.land.replace('The ', '')}</Text>
                </Pressable>
              );
            })}
          </View>
          <View pointerEvents="none" style={{ marginTop: 12 }}>
            <Text style={{ fontFamily: F.displayHeavy, fontSize: 24, color: '#fff', textShadowColor: 'rgba(4,20,40,0.6)', textShadowRadius: 8 }}>{fs.land}</Text>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: '#fff', textShadowColor: 'rgba(4,20,40,0.8)', textShadowRadius: 6 }}>
              {fsOpen ? `${fs.name} · ${fsDone} of ${fs.lessons.length} lessons` : `Mist clears after ${LESSON_BY_ID[fsPrev?.lessons.at(-1) ?? '']?.title}`}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      {/* one button: step back to see it all, or come back to where you are */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 112, alignItems: 'center' }}>
        <Pressable accessibilityRole="button" onPress={() => { tap(); if (view.home) map.current?.overview(); else map.current?.findMe(); }}
          style={{ paddingHorizontal: 18, height: 44, borderRadius: 22, justifyContent: 'center', backgroundColor: 'rgba(4,16,30,0.82)' }}>
          <Text style={{ fontFamily: F.bodyBold, fontSize: 14, color: '#fff' }}>{view.home ? 'See the whole mountain' : 'Back to where I am'}</Text>
        </Pressable>
      </View>

      <Peek lesson={peek} onClose={() => setPeek(null)} />
    </View>
  );
}

// Lesson preview that slides up when a checkpoint is tapped.
function Peek({ lesson: l, onClose }: { lesson: Lesson | null; onClose: () => void }) {
  const { state, progressOf } = useStore();
  const [slide] = useState(() => new Animated.Value(0));
  useEffect(() => {
    slide.setValue(0);
    if (l) Animated.spring(slide, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 4 }).start();
  }, [l, slide]);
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
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(4,16,30,0.28)', justifyContent: 'flex-end' }}>
        <Animated.View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [360, 0] }) }] }}>
        <Pressable onPress={() => {}} style={{ padding: 14, paddingBottom: 28 }}>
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
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
