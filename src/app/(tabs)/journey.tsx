import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { StepRing } from '@/components/step-ring';
import { Button, Eyebrow, Glass, P } from '@/components/ui';
import { LESSONS, LESSON_BY_ID, STAGES, STEPS, cap, type Lesson } from '@/content';
import { tap } from '@/lib/feel';
import { currentLesson, isDone, lessonOpen, lightLevel, nextStep, stageOpen, stepsDone, useStore } from '@/lib/store';
import { C, F, MAX_W, STAGE_LOOK, type StageId } from '@/lib/theme';

// One continuous climb, read from the bottom up: the Garden at the base, then the
// Vineyard and the Mountain, with the Road leading off from the summit.

const ROW = 112; // vertical space per lesson
const BAND_PAD = 70; // space above and below the lessons inside a stage
const BOTTOM = 170; // clears the tab bar
const TOP = 230; // room for the summit, horizon and header
const NODE = 52;

type Band = { id: StageId; y0: number; y1: number }; // y0 = top edge, y1 = bottom edge (screen coords)

function useLayout(w: number) {
  return useMemo(() => {
    // Measure "up" from the bottom, then flip to screen coordinates.
    const ups: number[] = [];
    const bandUps: { id: StageId; from: number; to: number }[] = [];
    let up = BOTTOM;
    STAGES.forEach((s) => {
      const from = up;
      up += BAND_PAD;
      s.lessons.forEach(() => { ups.push(up); up += ROW; });
      up += BAND_PAD - ROW;
      bandUps.push({ id: s.id, from, to: up });
      up += 40;
    });
    const H = up + TOP;
    const amp = Math.max(60, w / 2 - 78);
    const pts = ups.map((u, i) => ({ x: w / 2 + Math.sin(i * 1.15 + 0.4) * amp, y: H - u }));
    const bands: Band[] = bandUps.map((b) => ({ id: b.id, y0: H - b.to - 20, y1: H - b.from + 20 }));
    return { H, pts, bands };
  }, [w]);
}

function curve(pts: { x: number; y: number }[]) {
  if (!pts.length) return '';
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], my = (a.y + b.y) / 2;
    d += ` C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}`;
  }
  return d;
}

// Small deterministic random so the scenery is the same every time.
function rand(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function Scenery({ band, w, dim }: { band: Band; w: number; dim: boolean }) {
  const { y0, y1 } = band;
  const h = y1 - y0;
  const look = STAGE_LOOK[band.id];
  const r = rand(band.id.length * 97 + Math.round(h));
  const op = dim ? 0.35 : 1;
  const edgeX = () => (r() < 0.5 ? r() * w * 0.2 : w * 0.8 + r() * w * 0.2);

  if (band.id === 'rooted') {
    // The Garden: soft green ground, trees and flowers.
    const trees = Array.from({ length: 9 }, () => ({ x: edgeX(), y: y0 + 60 + r() * (h - 90), s: 0.7 + r() * 0.6 }));
    const flowers = Array.from({ length: 26 }, () => ({ x: r() * w, y: y0 + r() * h, c: r() < 0.5 ? '#ffd27a' : '#ff9ad8' }));
    return (
      <G opacity={op}>
        <Rect x={0} y={y0} width={w} height={h} fill={`url(#band-${band.id})`} />
        <Path d={`M0 ${y0 + 40} Q ${w * 0.3} ${y0} ${w * 0.6} ${y0 + 30} T ${w} ${y0 + 20} V ${y1} H 0 Z`} fill="rgba(125,255,168,0.06)" />
        {flowers.map((f, i) => <Circle key={i} cx={f.x} cy={f.y} r={1.6} fill={f.c} opacity={0.55} />)}
        {trees.map((t, i) => (
          <G key={i} opacity={0.75}>
            <Rect x={t.x - 2 * t.s} y={t.y} width={4 * t.s} height={16 * t.s} fill="rgba(125,255,168,0.35)" />
            <Circle cx={t.x} cy={t.y - 4 * t.s} r={14 * t.s} fill="rgba(125,255,168,0.16)" stroke="rgba(125,255,168,0.5)" strokeWidth={1} />
            <Circle cx={t.x - 6 * t.s} cy={t.y + 2 * t.s} r={9 * t.s} fill="rgba(125,255,168,0.12)" />
          </G>
        ))}
      </G>
    );
  }
  if (band.id === 'growing') {
    // The Vineyard: amber hills and rows of vines.
    const rows = Array.from({ length: 7 }, (_, i) => y0 + 50 + (i * (h - 80)) / 6);
    return (
      <G opacity={op}>
        <Rect x={0} y={y0} width={w} height={h} fill={`url(#band-${band.id})`} />
        <Path d={`M0 ${y0 + 70} C ${w * 0.25} ${y0 + 10} ${w * 0.45} ${y0 + 90} ${w * 0.7} ${y0 + 40} S ${w} ${y0 + 50} ${w} ${y0 + 50} V ${y1} H 0 Z`} fill="rgba(255,179,71,0.05)" />
        {rows.map((y, i) => {
          const left = i % 2 === 0;
          const x0 = left ? 8 : w * 0.78, x1 = left ? w * 0.22 : w - 8;
          return (
            <G key={i}>
              <Line x1={x0} y1={y} x2={x1} y2={y - 6} stroke="rgba(255,179,71,0.45)" strokeWidth={1.2} />
              {Array.from({ length: 6 }, (_, k) => {
                const x = x0 + ((x1 - x0) * (k + 0.5)) / 6;
                return <Circle key={k} cx={x} cy={y - (6 * (k + 0.5)) / 6 + 5} r={2.6} fill="rgba(214,140,255,0.55)" />;
              })}
            </G>
          );
        })}
      </G>
    );
  }
  if (band.id === 'established') {
    // The Mountain: a cold blue range across the top of the stage, rocks below.
    const base = y0 + 300;
    const tops = [0, 0.14, 0.27, 0.42, 0.55, 0.7, 0.84, 1].map((f, i) => ({ x: f * w, y: y0 + (i % 2 ? 40 + r() * 50 : 150 + r() * 60) }));
    const ridge = `M0 ${y1} L0 ${base} ` + tops.map((t) => `L${t.x} ${t.y}`).join(' ') + ` L${w} ${base} L${w} ${y1} Z`;
    return (
      <G opacity={op}>
        <Rect x={0} y={y0} width={w} height={h} fill={`url(#band-${band.id})`} />
        <Path d={ridge} fill="url(#ridgefill)" />
        <Path d={`M0 ${base} ` + tops.map((t) => `L${t.x} ${t.y}`).join(' ') + ` L${w} ${base}`} fill="none" stroke="rgba(111,184,255,0.45)" strokeWidth={1.2} />
        {tops.filter((_, i) => i % 2).map((t, i) => (
          <Path key={i} d={`M${t.x - 14} ${t.y + 18} L${t.x} ${t.y} L${t.x + 14} ${t.y + 18} L${t.x + 5} ${t.y + 13} L${t.x - 4} ${t.y + 17} Z`} fill="rgba(234,247,249,0.5)" />
        ))}
        {Array.from({ length: 16 }, (_, i) => <Ellipse key={i} cx={edgeX()} cy={base + 40 + r() * (h - 360)} rx={5 + r() * 7} ry={3 + r() * 3} fill="rgba(111,184,255,0.18)" />)}
      </G>
    );
  }
  // The Road: warm light and a road running to the horizon.
  const horizon = y0 + 30;
  return (
    <G opacity={op}>
      <Rect x={0} y={y0} width={w} height={h} fill={`url(#band-${band.id})`} />
      <Polygon points={`${w * 0.5 - 6},${horizon} ${w * 0.5 + 6},${horizon} ${w * 0.95},${y1} ${w * 0.05},${y1}`} fill="rgba(255,241,201,0.06)" stroke="rgba(255,241,201,0.25)" strokeWidth={1} />
      {Array.from({ length: 8 }, (_, i) => {
        const t = (i + 1) / 9, y = horizon + (y1 - horizon) * t * t;
        return <Line key={i} x1={w / 2} y1={y} x2={w / 2} y2={y + 4 + 14 * t} stroke="rgba(255,241,201,0.35)" strokeWidth={1 + 2 * t} />;
      })}
      <Line x1={0} y1={horizon} x2={w} y2={horizon} stroke={`rgba(${look.rgb},0.35)`} strokeWidth={1} />
    </G>
  );
}

export default function Journey() {
  const { state } = useStore();
  const [w, setW] = useState(Math.min(MAX_W, 380));
  const [peek, setPeek] = useState<Lesson | null>(null);
  const scroller = useRef<ScrollViewInstance>(null);
  const { H, pts, bands } = useLayout(w);
  const cur = currentLesson(state);
  const curIdx = LESSONS.findIndex((l) => l.id === cur.id);
  const allDone = isDone(state, cur.id);
  const light = lightLevel(state);
  const look = STAGE_LOOK[cur.stage];
  const [pulse] = useState(() => new Animated.Value(0));
  const [viewH, setViewH] = useState(700);

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  // Open the map scrolled to "you are here".
  useEffect(() => {
    const y = pts[curIdx]?.y ?? H;
    const t = setTimeout(() => scroller.current?.scrollTo({ y: Math.max(0, y - viewH * 0.55), animated: false }), 60);
    return () => clearTimeout(t);
  }, [pts, curIdx, H, viewH]);

  const jump = (id: StageId) => {
    tap();
    const b = bands.find((x) => x.id === id);
    if (b) scroller.current?.scrollTo({ y: Math.max(0, b.y1 - viewH + 110), animated: true });
  };

  const donePts = pts.slice(0, allDone ? pts.length : curIdx + 1);
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] });
  const summit = pts[LESSON_BY_ID['summit-story'] ? LESSONS.findIndex((l) => l.id === 'summit-story') : pts.length - 1];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }} onLayout={(e) => { setW(e.nativeEvent.layout.width); setViewH(e.nativeEvent.layout.height); }}>
          <ScrollView ref={scroller} contentContainerStyle={{ height: H }} showsVerticalScrollIndicator={false}>
            <Svg width={w} height={H} style={{ position: 'absolute' }}>
              <Defs>
                <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#1a1408" stopOpacity={0.25 + light * 0.6} />
                  <Stop offset="0.35" stopColor="#06101c" />
                  <Stop offset="1" stopColor="#010206" />
                </LinearGradient>
                <RadialGradient id="sun" cx="50%" cy="0%" r="70%">
                  <Stop offset="0" stopColor="#fff1c9" stopOpacity={0.15 + light * 0.5} />
                  <Stop offset="1" stopColor="#fff1c9" stopOpacity={0} />
                </RadialGradient>
                {bands.map((b) => (
                  <LinearGradient key={b.id} id={`band-${b.id}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={STAGE_LOOK[b.id].color} stopOpacity={0} />
                    <Stop offset="0.5" stopColor={STAGE_LOOK[b.id].color} stopOpacity={0.05 + light * 0.06} />
                    <Stop offset="1" stopColor={STAGE_LOOK[b.id].color} stopOpacity={0} />
                  </LinearGradient>
                ))}
                <LinearGradient id="ridgefill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#6fb8ff" stopOpacity={0.1} />
                  <Stop offset="0.35" stopColor="#6fb8ff" stopOpacity={0.05} />
                  <Stop offset="1" stopColor="#6fb8ff" stopOpacity={0} />
                </LinearGradient>
                <LinearGradient id="fog" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#010206" stopOpacity={0.55} />
                  <Stop offset="0.5" stopColor="#0a1420" stopOpacity={0.82} />
                  <Stop offset="1" stopColor="#010206" stopOpacity={0.6} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={w} height={H} fill="url(#sky)" />
              <Rect x={0} y={0} width={w} height={420} fill="url(#sun)" />
              {Array.from({ length: 50 }, (_, i) => {
                const r = rand(i + 11);
                return <Circle key={i} cx={r() * w} cy={r() * 260} r={r() * 1.3 + 0.3} fill="#fff" opacity={0.2 + r() * 0.5} />;
              })}
              {bands.map((b) => <Scenery key={b.id} band={b} w={w} dim={!stageOpen(state, b.id)} />)}

              {/* the trail: full route dim, travelled part glowing */}
              <Path d={curve(pts)} stroke="rgba(120,200,255,0.10)" strokeWidth={12} fill="none" strokeLinecap="round" />
              <Path d={curve(pts)} stroke="rgba(120,200,255,0.35)" strokeWidth={2} strokeDasharray="2 9" fill="none" strokeLinecap="round" />
              {STAGES.map((s) => {
                // each stretch of travelled trail glows in its own stage color
                const idx = LESSONS.map((l, i) => (l.stage === s.id ? i : -1)).filter((i) => i >= 0 && i < donePts.length);
                if (!idx.length) return null;
                const seg = pts.slice(Math.max(0, idx[0] - 1), idx[idx.length - 1] + 1);
                const c = STAGE_LOOK[s.id].color;
                return (
                  <G key={`trail-${s.id}`}>
                    <Path d={curve(seg)} stroke={c} strokeOpacity={0.25} strokeWidth={14} fill="none" strokeLinecap="round" />
                    <Path d={curve(seg)} stroke={c} strokeWidth={3} fill="none" strokeLinecap="round" />
                  </G>
                );
              })}

              {/* summit flag */}
              {summit ? (
                <G>
                  <Line x1={summit.x} y1={summit.y - 34} x2={summit.x} y2={summit.y - 84} stroke={C.gold} strokeWidth={2} />
                  <Polygon points={`${summit.x},${summit.y - 84} ${summit.x + 26},${summit.y - 76} ${summit.x},${summit.y - 68}`} fill={C.gold} />
                </G>
              ) : null}

              {/* fog over stages that aren't open yet */}
              {bands.map((b) => (!stageOpen(state, b.id) ? (
                <G key={`fog-${b.id}`}>
                  <Rect x={0} y={b.y0} width={w} height={b.y1 - b.y0} fill="url(#fog)" />
                  {Array.from({ length: 6 }, (_, i) => {
                    const r = rand(i * 7 + b.y0);
                    return <Ellipse key={i} cx={r() * w} cy={b.y0 + r() * (b.y1 - b.y0)} rx={60 + r() * 80} ry={16 + r() * 14} fill="#9fb4c8" opacity={0.06} />;
                  })}
                </G>
              ) : null))}
            </Svg>

            {/* stage labels */}
            {bands.map((b, si) => {
              const s = STAGES[si];
              const open = stageOpen(state, b.id);
              return (
                <View key={`lbl-${b.id}`} style={{ position: 'absolute', left: 14, top: b.y1 - (open ? 46 : 62) }} pointerEvents="none">
                  <Text style={{ fontFamily: F.displayHeavy, fontSize: 15, color: STAGE_LOOK[b.id].color, opacity: open ? 1 : 0.6 }}>{s.land.toUpperCase()}</Text>
                  <Text style={{ fontFamily: F.bodySemi, fontSize: 11, color: C.mute }}>{s.name} · {s.when}</Text>
                  {!open && si > 0 ? (
                    <Text style={{ fontFamily: F.bodySemi, fontSize: 11, color: C.mute, marginTop: 2 }}>☁ Fog clears after {LESSON_BY_ID[STAGES[si - 1].lessons.at(-1) ?? '']?.title}</Text>
                  ) : null}
                </View>
              );
            })}

            {/* lesson nodes */}
            {LESSONS.map((l, i) => {
              const p = pts[i];
              const done = isDone(state, l.id);
              const open = lessonOpen(state, l);
              const here = i === curIdx && !done;
              const special = l.milestone || l.finale;
              const sl = STAGE_LOOK[l.stage];
              const leftSide = p.x > w / 2;
              const size = here ? NODE + 10 : NODE;
              return (
                <Pressable key={l.id} onPress={() => { tap(); setPeek(l); }}
                  accessibilityLabel={`${l.title}${done ? ', done' : here ? ', you are here' : open ? '' : ', locked'}`}
                  style={{ position: 'absolute', left: p.x - size / 2, top: p.y - size / 2, width: size, height: size }}>
                  {here ? (
                    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: sl.color, opacity: ringOpacity, transform: [{ scale: ringScale }] }} />
                  ) : null}
                  <View style={{
                    flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
                    borderWidth: here ? 3 : 2,
                    borderColor: special && (open || done) ? C.gold : open || done ? sl.color : 'rgba(120,200,255,0.18)',
                    backgroundColor: done ? sl.color : here ? `rgba(${sl.rgb},0.22)` : 'rgba(4,10,18,0.92)',
                  }}>
                    <Text style={{ fontFamily: F.displayHeavy, fontSize: here ? 20 : 16, color: done ? C.bg : here ? C.ink : open ? C.ink : C.faint }}>
                      {here ? (state.name || 'Y')[0].toUpperCase() : done ? '✓' : special ? '⚑' : String(l.num)}
                    </Text>
                  </View>
                  {special ? (
                    <View pointerEvents="none" style={{ position: 'absolute', top: -10, right: -6, width: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 10, color: C.bg, fontFamily: F.bodyBold }}>★</Text>
                    </View>
                  ) : null}
                  <View pointerEvents="none" style={{ position: 'absolute', top: size / 2 - 17, width: 130, ...(leftSide ? { right: size + 8 } : { left: size + 8 }) }}>
                    <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 14, color: open || done ? C.ink : C.faint, textAlign: leftSide ? 'right' : 'left' }}>{l.title}</Text>
                    <Text style={{ fontFamily: F.bodySemi, fontSize: 11, color: here ? sl.color : special ? C.gold : C.mute, textAlign: leftSide ? 'right' : 'left' }}>
                      {here ? 'You are here' : done ? 'Complete' : l.milestone ? 'Milestone' : l.finale ? 'Stage finale' : `Lesson ${l.num}`}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* header: light level and stage jumps */}
          <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, backgroundColor: 'rgba(1,2,6,0.72)' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Eyebrow color={look.color}>Your climb</Eyebrow>
              <Text style={{ fontFamily: F.bodyBold, color: C.gold, fontSize: 12 }}>✦ Light {Math.round(light * 100)}%</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
              {[...STAGES].reverse().map((s) => {
                const open = stageOpen(state, s.id);
                const sl = STAGE_LOOK[s.id];
                return (
                  <Pressable key={s.id} onPress={() => jump(s.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: s.id === cur.stage ? sl.color : C.line, backgroundColor: C.glass }}>
                    <Text style={{ fontFamily: F.bodyBold, fontSize: 12, color: open ? sl.color : C.faint }}>{open ? '' : '🔒 '}{s.land.replace('The ', '')}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </SafeAreaView>

      <Peek lesson={peek} onClose={() => setPeek(null)} />
    </View>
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
            {l.badge ? <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: C.gold }}>Badge: {l.badge.name} ({l.badge.ref})</Text> : null}
            {open ? (
              <Button
                kind={done ? 'ghost' : 'primary'}
                title={done ? 'Review this lesson' : n ? `Continue · step ${n + 1} of 7` : 'Start lesson'}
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
