import AsyncStorage from '@react-native-async-storage/async-storage';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Animated, AppState, PanResponder, Platform, View, type GestureResponderEvent } from 'react-native';
import * as THREE from 'three';

import { buildMarkers } from './mountain/markers';
import { HS, NODES, STAGE_OF, bandMid, bandOf, clamp, mix, radius, step01 } from './mountain/terrain';
import { buildWorld, type Progress } from './mountain/world';

// The 3D Journey mountain: three.js on expo-gl, so web, iOS and Android share
// this code. This file is the camera, the touch controls and the draw loop.
// What the mountain looks like is in ./mountain.

export type MapHandle = { flyToStage: (si: number) => void; flyToLesson: (i: number) => void; findMe: () => void; overview: () => void };
/** What the screen around the map needs to know. home: zoomed in on the current checkpoint. */
export type MapView = { stage: number; near: boolean; home: boolean };

type Props = {
  progress: Progress;
  /** The map only draws while this is true. */
  active: boolean;
  /** A preview is open at the bottom, so keep the checkpoint above it. */
  sheet: boolean;
  onTapLesson: (i: number) => void;
  onView: (v: MapView) => void;
  /** Follows the current checkpoint on screen. */
  pin: Animated.ValueXY;
  pinOpacity: Animated.Value;
  handle?: Ref<MapHandle>;
};

// Zoom: standing in an area, and the whole mountain at once.
const Z_IN = 0.8, Z_NEAR = 1.5, Z_FAR = 4.9;
const FAR_H = 0.43;
// How many finished lessons the map has already shown growing, so new ones
// still bloom in front of you if you finished them before opening the map.
const SEEN = 'anothen-map-seen';

const nearness = (z: number) => 1 - step01(Z_NEAR + 0.2, Z_FAR, z);
// Look a little above the lowest checkpoints, so the shore does not fill half the screen.
const eyeLevel = (i: number) => Math.max(0.095, NODES[i].h);
const finished = (p: Progress) => p.done.filter(Boolean).length;
/** The same journey as it stood after the first n finished lessons. */
function rewind(p: Progress, n: number): Progress {
  let left = n;
  const done = p.done.map((d) => d && left-- > 0);
  const next = done.indexOf(false), stage = next < 0 ? STAGE_OF.length : STAGE_OF[next];
  return { done, current: next < 0 ? done.length - 1 : next, stageOpen: p.stageOpen.map((o, i) => o && i <= stage) };
}

export function MountainMap({ progress, active, sheet, onTapLesson, onView, pin, pinOpacity, handle }: Props) {
  const start = NODES[progress.current];
  // a, h: the spot being looked at. z: how far back. t-prefixed values are where the camera is heading.
  const cam = useRef({ a: start.a + 0.5, ta: start.a, h: start.h + 0.05, th: eyeLevel(progress.current), z: Z_NEAR * 1.7, tz: Z_NEAR, sheet: 0, dragging: false, touched: 0, homeAt: 0 });
  const live = useRef({ progress, sheet, active });
  const cbs = useRef({ onTapLesson, onView });
  const size = useRef({ w: 1, h: 1 });
  const engine = useRef<{ wake: () => void; stop: () => void; pick: (x: number, y: number) => number } | null>(null);
  const mounted = useRef(true);

  useEffect(() => { cbs.current = { onTapLesson, onView }; }, [onTapLesson, onView]);
  useEffect(() => { live.current = { progress, sheet, active }; if (active) engine.current?.wake(); }, [progress, sheet, active]);
  useEffect(() => {
    mounted.current = true;
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') engine.current?.wake(); });
    return () => { mounted.current = false; sub.remove(); engine.current?.stop(); };
  }, []);

  const lookAt = (h: number, a: number, z?: number) => {
    const c = cam.current;
    c.th = h;
    c.ta = a + Math.round((c.a - a) / (Math.PI * 2)) * Math.PI * 2; // the short way around
    if (z !== undefined) c.tz = z;
    c.homeAt = 0;
    c.touched = Date.now();
  };
  const goTo = (i: number) => lookAt(eyeLevel(i), NODES[i].a, Z_NEAR);

  useImperativeHandle(handle, () => ({
    flyToStage: (si) => {
      const here = live.current.progress.current;
      if (STAGE_OF[here] === si) return goTo(here);
      const first = NODES[STAGE_OF.indexOf(si)];
      lookAt(mix(first.h, bandMid(si), 0.5), first.a + 0.15, Z_NEAR * 1.15);
    },
    flyToLesson: goTo,
    findMe: () => goTo(live.current.progress.current),
    overview: () => lookAt(FAR_H, cam.current.ta, Z_FAR),
  }));

  // How far back the camera stands. Tall phone screens see less across, so they step back more.
  const distance = (z: number) => z * clamp(0.8 / (size.current.w / size.current.h), 1.15, 1.75);
  const FOV = 38, HALF = Math.tan((FOV / 2) * (Math.PI / 180));

  // Drag to move along the slope, pinch to zoom, tap a checkpoint.
  const touch = useRef({ moved: false, pinch: 0, z0: 0, lx: 0, ly: 0 });
  const move = (dx: number, dy: number) => {
    const c = cam.current, perPx = (2 * HALF * distance(c.tz)) / size.current.h, n = nearness(c.tz);
    c.ta += (dx * perPx) / Math.max(0.4, mix(1.1, radius(clamp(c.th)), n));
    c.th = clamp(c.th + (dy * perPx) / HS, 0.02, 0.97);
    c.homeAt = 0;
    c.touched = Date.now();
  };
  // The handlers only touch refs when a gesture fires, never during render.
  /* eslint-disable react-hooks/refs */
  const [responder] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { touch.current = { moved: false, pinch: 0, z0: cam.current.tz, lx: 0, ly: 0 }; cam.current.dragging = true; },
    onPanResponderMove: (e: GestureResponderEvent, g) => {
      const tc = touch.current, ts = e.nativeEvent.touches;
      if (ts && ts.length === 2) {
        const d = Math.hypot(ts[0].pageX - ts[1].pageX, ts[0].pageY - ts[1].pageY);
        if (!tc.pinch) { tc.pinch = d; tc.z0 = cam.current.tz; }
        cam.current.tz = clamp(tc.z0 * (tc.pinch / d), Z_IN, Z_FAR);
        cam.current.homeAt = 0;
        cam.current.touched = Date.now();
        tc.moved = true;
      } else if (!tc.pinch) {
        if (Math.hypot(g.dx, g.dy) > 6) tc.moved = true;
        if (tc.moved) move(g.dx - tc.lx, g.dy - tc.ly);
      }
      tc.lx = g.dx;
      tc.ly = g.dy;
    },
    onPanResponderRelease: (e, g) => {
      cam.current.dragging = false;
      if (touch.current.pinch) return;
      if (touch.current.moved) { move(clamp(g.vx, -2, 2) * 110, clamp(g.vy, -2, 2) * 110); return; } // a flick keeps gliding
      const i = engine.current?.pick(e.nativeEvent.locationX, e.nativeEvent.locationY) ?? -1;
      if (i >= 0) cbs.current.onTapLesson(i);
    },
    onPanResponderTerminate: () => { cam.current.dragging = false; },
  }));
  /* eslint-enable react-hooks/refs */

  const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
    const seen = parseInt((await AsyncStorage.getItem(SEEN).catch(() => null)) ?? '', 10);
    if (!mounted.current) return;
    let shown = live.current.progress;
    if (seen >= 0 && seen < finished(shown)) shown = rewind(shown, seen);
    const saveSeen = () => { AsyncStorage.setItem(SEEN, String(finished(live.current.progress))).catch(() => {}); };

    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const canvas = Platform.OS === 'web'
      ? (gl.canvas as HTMLCanvasElement)
      : ({ width: W, height: H, style: {}, addEventListener: () => {}, removeEventListener: () => {}, clientHeight: H, getContext: () => gl } as unknown as HTMLCanvasElement);
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl as unknown as WebGL2RenderingContext, antialias: true });
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      cam.current.tz = clamp(cam.current.tz * Math.exp(e.deltaY * 0.0015), Z_IN, Z_FAR);
      cam.current.homeAt = 0;
      cam.current.touched = Date.now();
    };
    // Phone browsers follow a tap with a pretend mouse click, which would land on the preview and close it.
    const noClick = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    if (Platform.OS === 'web') {
      canvas.style.touchAction = 'none';
      canvas.addEventListener('wheel', wheel, { passive: false });
      canvas.addEventListener('touchend', noClick, { passive: false });
    }
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // only redrawn when the light or the plants move

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 80);
    const world = buildWorld(scene, shown);
    const markers = buildMarkers(scene, shown);
    if (shown === live.current.progress) saveSeen();
    else { const n = NODES[shown.current]; Object.assign(cam.current, { a: n.a + 0.4, ta: n.a, h: n.h, th: eyeLevel(shown.current) }); }

    let raf = 0, last = 0, clock = 0, skip = false, view: MapView | null = null;
    const target = new THREE.Vector3(), out = new THREE.Vector3();
    const running = () => mounted.current && live.current.active && (Platform.OS === 'web' || AppState.currentState !== 'background');

    const frame = () => {
      raf = 0;
      if (!running()) return;
      raf = requestAnimationFrame(frame);
      const now = Date.now(), c = cam.current;
      // Nothing moving but leaves and light: half the frames are plenty, and kinder to the battery.
      skip = !skip && !c.dragging && !world.growing() && now - c.touched > 2500;
      if (skip) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
      last = now;
      clock += dt;

      const p = live.current.progress;
      if (p !== shown && clock > 0.9) {
        const more = finished(p) > finished(shown);
        // Watch the area you just finished come alive, then walk on to the next checkpoint.
        if (more) { goTo(shown.current); c.homeAt = clock + 2.6; } else if (p.current !== shown.current) goTo(p.current);
        shown = p;
        world.grow(p);
        markers.set(p);
        saveSeen();
      }
      if (c.homeAt && clock > c.homeAt) goTo(p.current);

      const bw = gl.drawingBufferWidth, bh = gl.drawingBufferHeight;
      if (bw !== canvas.width || bh !== canvas.height || Math.abs(camera.aspect - bw / bh) > 0.001) {
        renderer.setSize(bw, bh, false);
        camera.aspect = bw / bh;
        camera.updateProjectionMatrix();
      }

      // ease toward the target at the same speed on any screen refresh rate
      const near = nearness(c.z);
      if (near < 0.1 && !c.dragging && now - c.touched > 5000) c.ta += dt * 0.06;
      const k = 1 - Math.exp(-dt * (c.dragging ? 16 : 4.5));
      c.a += (c.ta - c.a) * k;
      c.h += (c.th - c.h) * k;
      c.z += (c.tz - c.z) * k;
      c.sheet += ((live.current.sheet ? 1 : 0) - c.sheet) * k;
      const d = distance(c.z), pitch = mix(0.2, 0.36, near);
      const r = radius(c.h) * near;
      out.set(Math.cos(c.a), 0, Math.sin(c.a));
      target.copy(out).multiplyScalar(r);
      target.y = mix(mix(FAR_H, c.h, 0.35), c.h, near) * HS + d * (0.02 - 0.15 * c.sheet);
      camera.position.copy(target).addScaledVector(out, d * Math.cos(pitch));
      camera.position.y += d * Math.sin(pitch);
      camera.lookAt(target);
      camera.updateMatrixWorld();

      renderer.shadowMap.needsUpdate = world.tick(clock, dt, c.a, camera.position);
      markers.tick(clock, dt, camera, (2 * HALF) / size.current.h, near);
      renderer.render(scene, camera);
      gl.endFrameEXP();

      const here = markers.project(shown.current, camera);
      pin.setValue({ x: here.x * size.current.w, y: here.y * size.current.h });
      pinOpacity.setValue(shown.done[shown.current] ? 0 : here.shown * step01(0.5, 1, near) * (1 - c.sheet));
      const next: MapView = {
        stage: near > 0.5 ? bandOf(clamp(c.th)) : STAGE_OF[shown.current],
        near: nearness(c.tz) > 0.5,
        home: nearness(c.tz) > 0.5 && here.shown > 0.4 && here.x > 0.05 && here.x < 0.95 && here.y > 0.15 && here.y < 0.85,
      };
      if (!view || view.stage !== next.stage || view.near !== next.near || view.home !== next.home) { view = next; cbs.current.onView(next); }
    };

    engine.current = {
      wake: () => { if (!raf && running()) { last = 0; raf = requestAnimationFrame(frame); } },
      stop: () => { if (raf) cancelAnimationFrame(raf); renderer.dispose(); },
      // the checkpoint nearest your finger, if one is close enough
      pick: (x, y) => {
        let best = -1, bd = 34;
        NODES.forEach((_, i) => {
          const q = markers.project(i, camera), dd = Math.hypot(q.x * size.current.w - x, q.y * size.current.h - y);
          if (q.shown > 0.3 && dd < bd) { bd = dd; best = i; }
        });
        return best;
      },
    };
    engine.current.wake();
  };

  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => { size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; }}
      {...responder.panHandlers}>
      <GLView style={{ flex: 1 }} onContextCreate={onContextCreate} />
    </View>
  );
}
