import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { PanResponder, Platform, View, type GestureResponderEvent } from 'react-native';
import * as THREE from 'three';

import { LESSONS, STAGES } from '@/content';

// ---------------------------------------------------------------------------
// The 3D Journey mountain. A real WebGL scene (three.js on expo-gl) so it runs on
// web, iOS and Android from the same code. Each stage is a level of the mountain
// with its own world: Garden (trees and flowers), Vineyard (terraced vines),
// Ridge (rock, pines and snow), the Summit (a lit road winding up the snowfield)
// and the Beacon (the cross and a fire at the very top that lights up as you arrive).
// ---------------------------------------------------------------------------

export const STAGE_HEX = ['#7dffa8', '#ffb347', '#6fb8ff', '#dff1ff', '#ffd9a0'];
const HS = 1.75; // mountain height
const BANDS: [number, number][] = [[0.03, 0.17], [0.23, 0.4], [0.47, 0.7], [0.77, 0.86], [0.93, 0.95]];
const GATES = [0.2, 0.435, 0.735, 0.895];

const hrad = (h: number) => 0.05 + 1.08 * Math.pow(Math.max(0, 1 - h), 1.05);
const rough = (h: number, a: number) =>
  0.018 * Math.sin(a * 23 + h * 41) + 0.012 * Math.sin(a * 37 - h * 63) + (h > 0.49 && h < 0.83 ? 0.028 * Math.sin(a * 13 + h * 29) * Math.sin(a * 7 - h * 17) : 0);
const hsurf = (h: number, a: number) => hrad(h) * (1 + 0.07 * Math.sin(3 * a + h * 9) + 0.045 * Math.sin(5 * a - h * 7) + 0.03 * Math.sin(8 * a + h * 3)) + rough(h, a) * hrad(h);
const bandOf = (h: number) => { const i = GATES.findIndex((g) => h < g); return i < 0 ? GATES.length : i; };
const surf = (h: number, a: number, off = 0) => {
  const r = hsurf(h, a) + off;
  return new THREE.Vector3(r * Math.cos(a), h * HS, r * Math.sin(a));
};

// Lesson node positions: spread through each stage's band, winding around the peak.
export const NODE_HA = (() => {
  const hs: number[] = [];
  STAGES.forEach((s, si) => {
    const [a, b] = BANDS[si];
    const k = s.lessons.length;
    for (let q = 0; q < k; q++) hs.push(k > 1 ? a + ((b - a) * q) / (k - 1) : a);
  });
  return hs.map((h, i) => ({ h, a: i * 1.02 + 0.4 }));
})();
const frontYaw = (a: number) => Math.PI / 2 - a;

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function glowTexture(inner = 1) {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      const v = Math.max(0, 1 - d);
      const a = Math.pow(v, 1.6) * inner;
      const i = (y * n + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(Math.min(1, a) * 255);
    }
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

export type MapState = {
  done: boolean[];
  current: number;
  stageOpen: boolean[];
  light: number; // 0..1
};
export type MapHandle = { flyToStage: (si: number) => void; findMe: () => void; zoom: (d: number) => void; overview: () => void };
export type Label = { i: number; x: number; y: number; front: boolean };

type Props = {
  state: MapState;
  onTapNode: (i: number) => void;
  onLabels: (labels: Label[], focusStage: number) => void;
  handle?: Ref<MapHandle>;
};

// Zoom limits, and the far view that shows the whole mountain at once.
const Z_MIN = 1.6, Z_MAX = 7, Z_NEAR = 3.1;
const OVERVIEW = { h: 0.42, z: 5.6 };

// The map opens zoomed out on the whole mountain, turned toward where you are.
function initialCam(cur: number) {
  const n = NODE_HA[cur] ?? NODE_HA[0];
  const yaw = frontYaw(n.a);
  return { yaw, tYaw: yaw, h: OVERVIEW.h, tH: OVERVIEW.h, z: OVERVIEW.z, tZ: OVERVIEW.z, idle: 0, dragging: false };
}

export function HoloMap({ state, onTapNode, onLabels, handle }: Props) {
  const cam = useRef(initialCam(state.current));
  const live = useRef(state);
  const cbs = useRef({ onTapNode, onLabels });
  const size = useRef({ w: 1, h: 1 });
  const pick = useRef<((x: number, y: number) => number) | null>(null);
  const alive = useRef(true);

  useEffect(() => { live.current = state; }, [state]);
  useEffect(() => { cbs.current = { onTapNode, onLabels }; }, [onTapNode, onLabels]);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const focus = (i: number) => {
    const c = cam.current;
    const n = NODE_HA[i];
    c.tH = Math.max(0, n.h - 0.03);
    c.tZ = Math.min(c.tZ, Z_NEAR);
    const fy = frontYaw(n.a);
    c.tYaw = fy + Math.round((c.yaw - fy) / (Math.PI * 2)) * Math.PI * 2;
    c.idle = Date.now();
  };

  useImperativeHandle(handle, () => ({
    flyToStage: (si: number) => {
      const ids = LESSONS.map((l, i) => (l.stage === STAGES[si].id ? i : -1)).filter((i) => i >= 0);
      focus(ids.includes(live.current.current) ? live.current.current : ids[0]);
      cam.current.tH = (BANDS[si][0] + BANDS[si][1]) / 2 - 0.04;
    },
    findMe: () => focus(live.current.current),
    zoom: (d: number) => { cam.current.tZ = Math.max(Z_MIN, Math.min(Z_MAX, cam.current.tZ + d)); cam.current.idle = Date.now(); },
    overview: () => { cam.current.tZ = OVERVIEW.z; cam.current.tH = OVERVIEW.h; cam.current.idle = Date.now(); },
  }));

  // Drag to spin and climb, pinch to zoom, tap a lesson.
  const gesture = useRef({ moved: false, pinch: 0, z0: 0, lx: 0, ly: 0 });
  // The handlers only touch refs when a gesture fires, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { gesture.current = { moved: false, pinch: 0, z0: cam.current.tZ, lx: 0, ly: 0 }; cam.current.dragging = true; cam.current.idle = Date.now(); },
    onPanResponderMove: (e: GestureResponderEvent, g) => {
      const touches = e.nativeEvent.touches;
      if (touches && touches.length === 2) {
        const d = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
        if (!gesture.current.pinch) gesture.current.pinch = d;
        cam.current.tZ = Math.max(Z_MIN, Math.min(Z_MAX, gesture.current.z0 * (gesture.current.pinch / d)));
        gesture.current.moved = true;
        return;
      }
      if (Math.hypot(g.dx, g.dy) > 6) gesture.current.moved = true;
      if (gesture.current.moved) {
        const ddx = g.dx - gesture.current.lx, ddy = g.dy - gesture.current.ly;
        cam.current.tYaw -= ddx * 0.0075;
        cam.current.tH = Math.max(0, Math.min(1, cam.current.tH + ddy * 0.0018));
      }
      gesture.current.lx = g.dx;
      gesture.current.ly = g.dy;
      cam.current.idle = Date.now();
    },
    onPanResponderRelease: (e) => {
      cam.current.dragging = false;
      if (!gesture.current.moved && pick.current) {
        const i = pick.current(e.nativeEvent.locationX, e.nativeEvent.locationY);
        if (i >= 0) cbs.current.onTapNode(i);
      }
    },
    onPanResponderTerminate: () => { cam.current.dragging = false; },
  }));

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const canvas = Platform.OS === 'web'
      ? (gl.canvas as HTMLCanvasElement)
      : ({ width: W, height: H, style: {}, addEventListener: () => {}, removeEventListener: () => {}, clientHeight: H, getContext: () => gl } as unknown as HTMLCanvasElement);
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl as unknown as WebGL2RenderingContext, antialias: true });
    // Mouse wheel / trackpad zoom on a computer.
    if (Platform.OS === 'web') {
      (canvas as HTMLCanvasElement).addEventListener('wheel', (e) => {
        e.preventDefault();
        cam.current.tZ = Math.max(Z_MIN, Math.min(Z_MAX, cam.current.tZ * Math.exp(e.deltaY * 0.0015)));
        cam.current.idle = Date.now();
      }, { passive: false });
    }
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.setClearColor('#02040c');
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#02040c', 0.12);
    const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 60);
    const glow = glowTexture();
    const st0 = live.current;
    const rnd = seeded(7);

    // ---- light ----
    const hemi = new THREE.HemisphereLight('#9fdcff', '#05121a', 0.7);
    const sun = new THREE.DirectionalLight('#fff1c9', 1.6);
    sun.position.set(2, 5, 3);
    const rim = new THREE.DirectionalLight('#c6ff3a', 0.6);
    rim.position.set(-3, 1, -2);
    const summitLight = new THREE.PointLight('#ffd27a', 2.2, 3, 1.5);
    summitLight.position.set(0, HS * 1.08, 0);
    scene.add(hemi, sun, rim, summitLight);

    // ---- stars ----
    {
      const n = 700, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = rnd() * Math.PI * 2, v = Math.acos(2 * rnd() - 1), r = 18 + rnd() * 6;
        pos.set([r * Math.sin(v) * Math.cos(u), Math.abs(r * Math.cos(v)) * 0.8 - 2, r * Math.sin(v) * Math.sin(u)], i * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfefff', size: 0.06, transparent: true, opacity: 0.8, fog: false })));
    }

    // ---- the mountain itself ----
    const ROWS = 110, COLS = 160;
    const mountainGeo = new THREE.BufferGeometry();
    const verts: number[] = [], colors: number[] = [], idx: number[] = [];
    const bandBase = [new THREE.Color('#1f6b45'), new THREE.Color('#7a5424'), new THREE.Color('#2d4566'), new THREE.Color('#9fb3c9'), new THREE.Color('#d8c08f')];
    const tmp = new THREE.Color();
    const colorAt = (h: number, a: number) => {
      const b = bandOf(h);
      tmp.copy(bandBase[b]);
      // blend into the next level near each gate
      const g = GATES[b];
      if (g !== undefined && h > g - 0.03) tmp.lerp(bandBase[b + 1], (h - (g - 0.03)) / 0.03 * 0.5);
      if (b > 0 && h < GATES[b - 1] + 0.03) tmp.lerp(bandBase[b - 1], (1 - (h - GATES[b - 1]) / 0.03) * 0.5);
      const v = 0.82 + 0.36 * (0.5 + 0.5 * Math.sin(a * 17 + h * 53) * Math.sin(a * 5 - h * 31));
      tmp.multiplyScalar(v);
      // snow on the upper mountain and the peak
      if ((b === 2 && h > 0.62 && Math.sin(a * 9 + h * 70) > 0.1 - (h - 0.62) * 6) || b === 3) tmp.lerp(new THREE.Color('#eef6ff'), b === 3 ? 0.55 : 0.75);
      if (b > 0 && !st0.stageOpen[b]) tmp.lerp(new THREE.Color('#1a2230'), 0.65);
      return tmp;
    };
    for (let r = 0; r <= ROWS; r++) {
      const h = (r / ROWS) * 0.985;
      for (let c = 0; c <= COLS; c++) {
        const a = (c / COLS) * Math.PI * 2;
        const p = surf(h, a);
        verts.push(p.x, p.y, p.z);
        const col = colorAt(h, a);
        colors.push(col.r, col.g, col.b);
      }
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i0 = r * (COLS + 1) + c, i1 = i0 + 1, i2 = i0 + COLS + 1, i3 = i2 + 1;
        idx.push(i0, i2, i1, i1, i2, i3);
      }
    }
    const apex = verts.length / 3;
    verts.push(0, HS, 0);
    colors.push(1, 0.97, 0.9);
    for (let c = 0; c < COLS; c++) { const i0 = ROWS * (COLS + 1) + c; idx.push(i0, apex, i0 + 1); }
    mountainGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    mountainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    mountainGeo.setIndex(idx);
    mountainGeo.computeVertexNormals();
    const mountainMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0.05 });
    scene.add(new THREE.Mesh(mountainGeo, mountainMat));

    // ---- holographic contour lines (the prototype's look) ----
    const contourMats: THREE.LineBasicMaterial[] = [];
    for (let h = 0.01; h < 0.97; h += 0.03) {
      const b = bandOf(h), open = b === 0 || st0.stageOpen[b];
      const pts: THREE.Vector3[] = [];
      for (let q = 0; q <= 120; q++) pts.push(surf(h, (q / 120) * Math.PI * 2, 0.006));
      const m = new THREE.LineBasicMaterial({ color: open ? STAGE_HEX[b] : '#5a6b8c', transparent: true, opacity: open ? 0.28 : 0.1, blending: THREE.AdditiveBlending, depthWrite: false });
      contourMats.push(m);
      scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), m));
    }

    // ---- trail through every lesson ----
    const trailPts: THREE.Vector3[] = [];
    const trailIdx: number[] = [];
    for (let i = 0; i < NODE_HA.length - 1; i++) {
      for (let s = 0; s < 16; s++) {
        const t = s / 16, A = NODE_HA[i], B = NODE_HA[i + 1];
        trailPts.push(surf(A.h + (B.h - A.h) * t, A.a + (B.a - A.a) * t, 0.03));
        trailIdx.push(i + t);
      }
    }
    trailPts.push(surf(NODE_HA.at(-1)!.h, NODE_HA.at(-1)!.a, 0.03));
    trailIdx.push(NODE_HA.length - 1);
    const fullCurve = new THREE.CatmullRomCurve3(trailPts);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(fullCurve, 600, 0.006, 6), new THREE.MeshBasicMaterial({ color: '#8af9ff', transparent: true, opacity: 0.35 })));
    const litCount = trailIdx.filter((x) => x <= st0.current + 0.001).length;
    let litCurve: THREE.CatmullRomCurve3 | null = null;
    if (litCount > 1) {
      litCurve = new THREE.CatmullRomCurve3(trailPts.slice(0, litCount));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(litCurve, 400, 0.011, 8), new THREE.MeshBasicMaterial({ color: '#fff1c9' })));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(litCurve, 400, 0.03, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })));
    }
    const nearTrail = (p: THREE.Vector3, d = 0.07) => trailPts.some((q) => q.distanceToSquared(p) < d * d);

    // ---- level 1: the Garden ----
    const dummy = new THREE.Object3D();
    const place = (h: number, a: number, s: number, lift = 0) => {
      const p = surf(h, a, -0.004);
      dummy.position.set(p.x, p.y + lift * s, p.z);
      dummy.rotation.set(0, rnd() * 6, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      return p;
    };
    const scatter = (count: number, h0: number, h1: number, make: (h: number, a: number, i: number) => void, avoid = 0.07) => {
      let n = 0, tries = 0;
      while (n < count && tries < count * 20) {
        tries++;
        const h = h0 + rnd() * (h1 - h0), a = rnd() * Math.PI * 2;
        if (nearTrail(surf(h, a), avoid)) continue;
        make(h, a, n++);
      }
    };
    const dimIf = (si: number, c: string) => (si === 0 || st0.stageOpen[si] ? c : '#2a3340');
    {
      const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(0.028, 0.08, 7), new THREE.MeshStandardMaterial({ color: dimIf(0, '#3fbf74'), flatShading: true, roughness: 0.8 }), 110);
      const round = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.026, 0), new THREE.MeshStandardMaterial({ color: dimIf(0, '#62d98f'), flatShading: true }), 60);
      const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.006, 0.03, 5), new THREE.MeshStandardMaterial({ color: '#6b4a2b' }), 170);
      let t = 0;
      scatter(110, 0.0, 0.21, (h, a, i) => { const s = 0.7 + rnd() * 0.7; place(h, a, s, 0.055); crowns.setMatrixAt(i, dummy.matrix); place(h, a, s, 0.015); trunks.setMatrixAt(t++, dummy.matrix); });
      scatter(60, 0.0, 0.21, (h, a, i) => { const s = 0.7 + rnd() * 0.6; place(h, a, s, 0.04); round.setMatrixAt(i, dummy.matrix); place(h, a, s, 0.012); trunks.setMatrixAt(t++, dummy.matrix); });
      trunks.count = t;
      scene.add(crowns, round, trunks);
      // flowers
      const n = 420, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      const fl = [new THREE.Color('#ff9ad8'), new THREE.Color('#ffd27a'), new THREE.Color('#ffffff'), new THREE.Color('#b18cff')];
      for (let i = 0; i < n; i++) {
        const h = rnd() * 0.21, a = rnd() * Math.PI * 2, p = surf(h, a, 0.004);
        pos.set([p.x, p.y, p.z], i * 3);
        const c = fl[i % 4];
        col.set([c.r, c.g, c.b], i * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.014, vertexColors: true })));
      // a pond at the foot of the garden
      const pond = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshStandardMaterial({ color: '#0e6f86', emissive: '#c6ff3a', emissiveIntensity: 0.25, roughness: 0.2, metalness: 0.4 }));
      pond.rotation.x = -Math.PI / 2;
      pond.position.set(Math.cos(2.6) * 1.32, 0.005, Math.sin(2.6) * 1.32);
      scene.add(pond);
    }

    // ---- level 2: the Vineyard ----
    {
      const vineMat = new THREE.MeshStandardMaterial({ color: dimIf(1, '#7fae3a'), flatShading: true });
      const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.035, 0.004), new THREE.MeshStandardMaterial({ color: '#8a6a43' }), 400);
      const bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.014, 0), vineMat, 900);
      const grapes: number[] = [];
      let pi = 0, bi = 0;
      for (let row = 0; row < 9; row++) {
        const h = GATES[0] + 0.02 + (row / 8) * (GATES[1] - GATES[0] - 0.04);
        for (let seg = 0; seg < 5; seg++) {
          const a0 = rnd() * Math.PI * 2, len = 0.35 + rnd() * 0.4;
          for (let k = 0; k < 18 && bi < 900; k++) {
            const a = a0 + (len * k) / 17;
            const p = surf(h, a, 0.01);
            if (nearTrail(p, 0.06)) continue;
            dummy.position.set(p.x, p.y + 0.018, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
            bushes.setMatrixAt(bi++, dummy.matrix);
            if (k % 3 === 0 && pi < 400) { dummy.position.set(p.x, p.y + 0.012, p.z); dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix); }
            if (rnd() < 0.7) grapes.push(p.x + (rnd() - 0.5) * 0.02, p.y + 0.006, p.z + (rnd() - 0.5) * 0.02);
          }
        }
      }
      posts.count = pi; bushes.count = bi;
      scene.add(posts, bushes);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(grapes, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.012, color: dimIf(1, '#b36cff') })));
    }

    // ---- level 3: the Ridge ----
    {
      const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.03, 0), new THREE.MeshStandardMaterial({ color: dimIf(2, '#5d7391'), flatShading: true, roughness: 1 }), 160);
      const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.075, 5), new THREE.MeshStandardMaterial({ color: dimIf(2, '#2f6f6a'), flatShading: true }), 90);
      scatter(160, GATES[1] + 0.01, GATES[2] - 0.01, (h, a, i) => { place(h, a, 0.5 + rnd() * 1.1, 0.01); dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix); }, 0.05);
      scatter(90, GATES[1] + 0.01, GATES[1] + 0.18, (h, a, i) => { place(h, a, 0.7 + rnd() * 0.6, 0.035); pines.setMatrixAt(i, dummy.matrix); });
      scene.add(rocks, pines);
    }

    // ---- level 4: the Summit, a lit road winding up the snowfield ----
    {
      const roadPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 120; s++) {
        const t = s / 120, h = GATES[2] + 0.01 + t * (GATES[3] - 0.01 - GATES[2]);
        roadPts.push(surf(h, 0.9 + t * 7.5, 0.012));
      }
      const road = new THREE.CatmullRomCurve3(roadPts);
      const open = st0.stageOpen[3];
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(road, 300, 0.012, 5), new THREE.MeshStandardMaterial({ color: open ? '#fff1c9' : '#3a4150', emissive: open ? '#ffd27a' : '#000000', emissiveIntensity: 0.35, roughness: 0.6 })));
      const lanterns: number[] = [];
      for (let s = 0; s <= 40; s++) { const p = road.getPoint(s / 40); lanterns.push(p.x, p.y + 0.03, p.z); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lanterns, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, map: glow, color: open ? '#ffd27a' : '#55606f', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    }
    const cross = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: 1.2, metalness: 0.3, roughness: 0.3 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.02), gold);
    post.position.y = 0.13;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.02), gold);
    arm.position.y = 0.18;
    cross.add(post, arm);
    cross.position.set(0, HS - 0.01, 0);
    scene.add(cross);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.set(0, HS + 3, 0);
    scene.add(beam);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffe2a0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.position.set(0, HS + 0.18, 0);
    halo.scale.setScalar(0.9);
    scene.add(halo);

    // ---- level 5: the Beacon, a fire at the top that others can see from far away ----
    const beaconOpen = !!st0.stageOpen[4];
    const flames: THREE.Sprite[] = [];
    {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.035, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#b8894a', emissive: '#5a3a12', metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide, flatShading: true }));
      bowl.position.set(0.16, HS - 0.035, 0);
      scene.add(bowl);
      for (let k = 0; k < 6; k++) {
        const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: k < 3 ? '#ffb347' : '#ffe9b0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: beaconOpen ? 0.9 : 0.25 }));
        f.position.set(0.16, HS + 0.01 + k * 0.025, 0);
        f.scale.setScalar(beaconOpen ? 0.16 - k * 0.012 : 0.07);
        f.userData = { k };
        flames.push(f);
        scene.add(f);
      }
    }
    // rings of light spreading out from the top
    const beaconRings: THREE.Mesh[] = [];
    for (let k = 0; k < 3; k++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = HS - 0.02;
      ring.userData = { off: k / 3 };
      if (beaconOpen) { beaconRings.push(ring); scene.add(ring); }
    }

    // ---- base platform ----
    {
      const grid = new THREE.GridHelper(6, 24, '#c6ff3a', '#c6ff3a');
      (grid.material as THREE.Material).transparent = true;
      (grid.material as THREE.Material).opacity = 0.07;
      grid.position.y = -0.01;
      scene.add(grid);
      [1.25, 1.42, 1.6].forEach((r, j) => {
        const pts: THREE.Vector3[] = [];
        for (let q = 0; q <= 128; q++) { const a = (q / 128) * Math.PI * 2; pts.push(new THREE.Vector3(r * Math.cos(a), -0.005, r * Math.sin(a))); }
        scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#c6ff3a', transparent: true, opacity: [0.5, 0.3, 0.18][j], blending: THREE.AdditiveBlending })));
      });
    }

    // ---- gates between levels ----
    const gateRings: { mesh: THREE.Mesh; open: boolean }[] = [];
    GATES.forEach((gh, gi) => {
      const open = st0.stageOpen[gi + 1];
      const pts: THREE.Vector3[] = [];
      for (let q = 0; q <= 128; q++) pts.push(surf(gh, (q / 128) * Math.PI * 2, 0.07));
      const ring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 256, 0.004, 4, true),
        new THREE.MeshBasicMaterial({ color: open ? STAGE_HEX[gi + 1] : '#8c9ab8', transparent: true, opacity: open ? 0.7 : 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      gateRings.push({ mesh: ring, open });
      scene.add(ring);
    });

    // ---- fog clouds over levels that aren't open yet ----
    const clouds: THREE.Sprite[] = [];
    STAGES.forEach((_, si) => {
      if (si === 0 || st0.stageOpen[si]) return;
      const [h0, h1] = [si === 0 ? 0 : GATES[si - 1], GATES[si] ?? 1];
      for (let k = 0; k < 22; k++) {
        const h = h0 + rnd() * (h1 - h0), a = rnd() * Math.PI * 2, p = surf(h, a, 0.08 + rnd() * 0.1);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#8fa3bb', transparent: true, opacity: 0.32, depthWrite: false }));
        s.position.copy(p);
        s.scale.set(0.55 + rnd() * 0.5, 0.25 + rnd() * 0.15, 1);
        s.userData = { a, h, off: 0.08 + rnd() * 0.1, sp: 0.02 + rnd() * 0.04 };
        clouds.push(s);
        scene.add(s);
      }
    });

    // ---- lesson nodes ----
    const nodeMeshes: THREE.Mesh[] = [];
    const nodePos: THREE.Vector3[] = [];
    const hitGeo = new THREE.SphereGeometry(0.075, 8, 6);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hits: THREE.Mesh[] = [];
    let curRing: THREE.Sprite | null = null;
    LESSONS.forEach((l, i) => {
      const { h, a } = NODE_HA[i];
      const p = surf(h, a, 0.045);
      nodePos.push(p);
      const si = STAGES.findIndex((s) => s.id === l.stage);
      const done = st0.done[i], cur = i === st0.current && !done, special = l.milestone || l.finale;
      const color = cur ? '#c6ff3a' : done ? STAGE_HEX[si] : '#22303f';
      const geo = special ? new THREE.OctahedronGeometry(0.05, 0) : new THREE.SphereGeometry(0.034, 20, 14);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color, emissive: done || cur ? color : STAGE_HEX[si], emissiveIntensity: done || cur ? 0.9 : 0.12, roughness: 0.35, metalness: 0.2,
      }));
      m.position.copy(p);
      scene.add(m);
      nodeMeshes.push(m);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: special && (done || cur) ? '#ffd27a' : color, transparent: true, opacity: done || cur ? 0.8 : 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
      sp.position.copy(p);
      sp.scale.setScalar(special ? 0.28 : 0.2);
      scene.add(sp);
      // stem down to the slope
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.05, 4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6 }));
      stem.position.set(p.x, p.y - 0.035, p.z);
      scene.add(stem);
      if (special) {
        const flag = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 5), gold);
        pole.position.y = 0.07;
        const cloth = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.14, 0), new THREE.Vector3(0.07, 0.12, 0), new THREE.Vector3(0, 0.1, 0)]), new THREE.MeshBasicMaterial({ color: '#ffd27a', side: THREE.DoubleSide }));
        flag.add(pole, cloth);
        flag.position.set(p.x * 1.03, p.y + 0.02, p.z * 1.03);
        flag.userData.flag = cloth;
        scene.add(flag);
      }
      if (cur) {
        curRing = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(0.6), color: '#c6ff3a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        curRing.position.copy(p);
        scene.add(curRing);
      }
      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.copy(p);
      hit.userData.i = i;
      hits.push(hit);
      scene.add(hit);
    });

    // "You are here": a floating hexagon above the current lesson
    const avatar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 6), new THREE.MeshStandardMaterial({ color: '#c6ff3a', emissive: '#7dff3a', emissiveIntensity: 1.2, metalness: 0.4, roughness: 0.25 }));
    avatar.rotation.x = Math.PI / 2;
    const avatarLine = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.1, 4), new THREE.MeshBasicMaterial({ color: '#ffd27a' }));
    scene.add(avatar, avatarLine);

    // ---- rising light motes ----
    const MOTES = 160;
    const moteData = Array.from({ length: MOTES }, () => ({ a: rnd() * 6.283, f: 1.04 + rnd() * 0.45, h0: rnd() * 1.2, sp: 0.02 + rnd() * 0.05 }));
    const motePos = new Float32Array(MOTES * 3);
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    scene.add(new THREE.Points(moteGeo, new THREE.PointsMaterial({ size: 0.03, map: glow, color: '#bff8ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));

    // ---- picking ----
    const ray = new THREE.Raycaster();
    pick.current = (x, y) => {
      const v = new THREE.Vector2((x / size.current.w) * 2 - 1, -(y / size.current.h) * 2 + 1);
      ray.setFromCamera(v, camera);
      const hit = ray.intersectObjects(hits, false)[0];
      return hit ? (hit.object.userData.i as number) : -1;
    };

    // ---- loop ----
    const t0 = Date.now();
    let lastLabels = 0;
    const proj = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const frame = () => {
      if (!alive.current) { renderer.dispose(); return; }
      requestAnimationFrame(frame);
      const now = Date.now(), t = (now - t0) / 1000;
      const st = live.current;
      const c = cam.current;
      const bw = gl.drawingBufferWidth, bh = gl.drawingBufferHeight;
      if (bw !== renderer.domElement.width || bh !== renderer.domElement.height) {
        renderer.setSize(bw, bh, false);
        camera.aspect = bw / bh;
        camera.updateProjectionMatrix();
      }
      if (!c.dragging && now - c.idle > 6000) c.tYaw += 0.0016;
      c.yaw += (c.tYaw - c.yaw) * 0.08;
      c.h += (c.tH - c.h) * 0.08;
      c.z += (c.tZ - c.z) * 0.08;
      const pitch = 0.38;
      const ty = c.h * HS + 0.1;
      // tall phone screens see less across, so step back to keep the whole slope in view
      const d = c.z * Math.max(1, 0.8 / camera.aspect);
      camera.position.set(d * Math.cos(pitch) * Math.sin(c.yaw), ty + d * Math.sin(pitch), d * Math.cos(pitch) * Math.cos(c.yaw));
      camera.lookAt(0, ty, 0);

      // light grows with progress
      const L = st.light;
      hemi.intensity = 0.45 + L * 0.7;
      sun.intensity = 1.1 + L * 1.1;
      // thin the haze as the camera pulls back, so the whole mountain shows when zoomed out
      (scene.fog as THREE.FogExp2).density = (0.16 - L * 0.08) * Math.min(1, Z_NEAR / c.z);

      const cur = st.current;
      const cp = nodePos[cur];
      const bob = Math.sin(t * 2.4) * 0.012;
      avatar.position.set(cp.x, cp.y + 0.14 + bob, cp.z);
      avatar.lookAt(camera.position);
      avatar.rotateX(Math.PI / 2);
      avatarLine.position.set(cp.x, cp.y + 0.075 + bob / 2, cp.z);
      if (curRing) {
        const ph = (t * 0.7) % 1;
        curRing.scale.setScalar(0.12 + ph * 0.35);
        curRing.material.opacity = 1 - ph;
      }
      halo.material.opacity = 0.7 + 0.25 * Math.sin(t * 1.5);
      cross.rotation.y = t * 0.3;
      gateRings.forEach((g) => { if (!g.open) (g.mesh.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.2 * Math.sin(t * 2); });
      flames.forEach((f) => {
        const k = (f.userData as { k: number }).k;
        f.position.y = HS + 0.01 + k * 0.025 + Math.sin(t * 6 + k) * 0.006;
        if (beaconOpen) f.scale.setScalar((0.16 - k * 0.012) * (0.85 + 0.25 * Math.sin(t * 9 + k * 1.7)));
      });
      beaconRings.forEach((r) => {
        const ph = (t * 0.25 + (r.userData as { off: number }).off) % 1;
        r.scale.setScalar(0.2 + ph * 3.2);
        (r.material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - ph);
      });
      clouds.forEach((s) => {
        const u = s.userData as { a: number; h: number; off: number; sp: number };
        u.a += u.sp * 0.016;
        s.position.copy(surf(u.h, u.a, u.off));
      });
      for (let i = 0; i < MOTES; i++) {
        const m = moteData[i];
        const h = (m.h0 + t * m.sp) % 1.15, a = m.a + t * 0.05, r = hrad(Math.min(h, 0.99)) * m.f + 0.05;
        motePos[i * 3] = r * Math.cos(a); motePos[i * 3 + 1] = h * HS; motePos[i * 3 + 2] = r * Math.sin(a);
      }
      moteGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
      gl.endFrameEXP();

      // labels for the lessons facing you, a few times a second
      if (now - lastLabels > 120) {
        lastLabels = now;
        camera.getWorldDirection(camDir);
        const out: Label[] = [];
        nodePos.forEach((p, i) => {
          const facing = p.x * camera.position.x + p.z * camera.position.z > 0;
          const near = Math.abs(NODE_HA[i].h - c.h) < 0.11 || i === cur;
          if (!near) return;
          proj.copy(p).project(camera);
          if (proj.z > 1) return;
          out.push({ i, x: (proj.x * 0.5 + 0.5) * size.current.w, y: (-proj.y * 0.5 + 0.5) * size.current.h, front: facing });
        });
        cbs.current.onLabels(out, c.z > Z_NEAR + 0.8 ? bandOf(NODE_HA[st.current]?.h ?? 0) : bandOf(c.h + 0.04));
      }
    };
    frame();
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
