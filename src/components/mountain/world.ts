import { Platform } from 'react-native';
import * as THREE from 'three';

import { COLS, GATES, HS, NODES, ROWS, STAGE_OF, TOP, TRAIL, TRAIL_STEPS, bandOf, clamp, heights, mix, radius, seeded, step01, surf, vnoise } from './terrain';

// Everything on the mountain you can look at. The whole world is driven by how
// much of the journey is finished: ground turns green, trees and flowers grow,
// the waterfall runs, vines fruit, birds arrive, lanterns light and the beacon
// catches fire, area by area, around the lessons you have done.

export type Progress = { done: boolean[]; current: number; stageOpen: boolean[] };

const V3 = THREE.Vector3;
const col = (c: string) => new THREE.Color(c);
const GROW_SECONDS = 2.6;

/** Soft round dot, used for light, mist and cloud. */
export function glowTexture(power = 1.6) {
  const n = 64, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const v = Math.max(0, 1 - Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2)), i = (y * n + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(Math.pow(v, power) * 255);
    }
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const NODE_AT = NODES.map((n) => { const r = radius(n.h); return new V3(r * Math.cos(n.a), n.h * HS, r * Math.sin(n.a)); });

/** How alive a spot is, 0..1: fullest close to finished lessons, full everywhere once the stage is done. */
function lifeAt(p: THREE.Vector3, si: number, s: Progress) {
  if (!s.stageOpen[si]) return 0.06;
  let near = 0, finished = 0, total = 0;
  for (let i = 0; i < NODE_AT.length; i++) {
    if (STAGE_OF[i] !== si) continue;
    total++;
    if (!s.done[i]) continue;
    finished++;
    near = Math.max(near, 1 - step01(0.22, 0.75, p.distanceTo(NODE_AT[i])));
  }
  const all = finished / total;
  return 0.42 + 0.58 * Math.max(near, all * all);
}
const stageLife = (si: number, s: Progress) => {
  const ids = STAGE_OF.map((x, i) => (x === si ? i : -1)).filter((i) => i >= 0);
  return ids.filter((i) => s.done[i]).length / ids.length;
};

type Item = { p: THREE.Vector3; si: number; s: number; ry: number; tilt: number; at: number; from: number; to: number };

export function buildWorld(scene: THREE.Scene, start: Progress) {
  const rnd = seeded(7);
  const glow = glowTexture();
  const puff = glowTexture(1.1);
  const tickers: ((t: number, dt: number, camA: number) => void)[] = [];
  // Called with the eased blend between the last progress and the new one.
  const growers: { aim: (s: Progress, first: boolean) => void; show: (u: number) => void }[] = [];

  // A single number that glides from its old value to its new one as you progress.
  const dial = (value: (s: Progress) => number, show: (v: number) => void) => {
    let from = 0, to = 0, now = 0;
    growers.push({
      aim: (s, first) => { to = value(s); from = first ? to : now; },
      show: (u) => { now = mix(from, to, u); show(now); },
    });
  };
  const openness = (si: number) => (s: Progress) => (s.stageOpen[si] ? 1 : 0);

  // ---- light: a sun that stays over your shoulder, so no side of the mountain is ever dark ----
  const hemi = new THREE.HemisphereLight('#e4f2ff', '#b7a98a', 1.75);
  const sun = new THREE.DirectionalLight('#fff0cf', 2.5);
  sun.castShadow = true;
  const shadowSize = Platform.OS === 'web' ? 2048 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -2.1, right: 2.1, top: 2.1, bottom: -2.1, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.025;
  sun.shadow.intensity = 0.62;
  sun.target.position.set(0, 1, 0);
  scene.add(hemi, sun, sun.target);

  // ---- sky: first light at the start, full morning by the end ----
  const EARLY = { top: col('#1f4f96'), mid: col('#5f9fd8'), low: col('#ffcfa3'), sea: col('#3f86ad') };
  const MORNING = { top: col('#2b86de'), mid: col('#8fd0f6'), low: col('#fff0cb'), sea: col('#3fa9c9') };
  // The sky and sea colors go straight to the screen, so they stay in display space.
  const raw = (c: THREE.Color) => { const k = c.clone().convertLinearToSRGB(); return new V3(k.r, k.g, k.b); };
  const skyU = { top: { value: new V3() }, mid: { value: new V3() }, low: { value: new V3() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float y = vP.y; vec3 c = mix(low, mid, smoothstep(-0.06, 0.2, y)); c = mix(c, top, smoothstep(0.16, 0.6, y)); gl_FragColor = vec4(c, 1.0); }',
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  const fog = new THREE.Fog('#ffffff', 6, 30);
  scene.fog = fog;

  // ---- the sea around the mountain ----
  const seaU = { t: { value: 0 }, deep: { value: new V3() }, haze: { value: new V3() } };
  const sea = new THREE.Mesh(new THREE.CircleGeometry(38, 48), new THREE.ShaderMaterial({
    fog: false, uniforms: seaU,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `precision highp float; uniform float t; uniform vec3 deep; uniform vec3 haze; varying vec2 vP;
      void main(){ float r = length(vP); float a = atan(vP.y, vP.x);
        float shore = 1.86 + 0.09*sin(3.0*a) + 0.06*sin(7.0*a+1.0);
        float w = sin(vP.x*9.0 + t*0.8 + sin(vP.y*7.0 + t*0.5)*1.4) * sin(vP.y*11.0 - t*0.6 + sin(vP.x*5.0)*1.2);
        vec3 c = mix(deep*1.35 + vec3(0.02,0.10,0.08), deep, smoothstep(shore, shore + 1.0, r));
        c += smoothstep(0.72, 1.0, w) * 0.16 * (1.0 - smoothstep(3.0, 9.0, r));
        float foam = smoothstep(0.05, 0.0, abs(r - shore - 0.05 - 0.03*sin(t*0.9 + a*9.0)));
        c = mix(c, vec3(1.0), foam*0.45);
        c = mix(c, haze, smoothstep(7.0, 34.0, r)*0.85);
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.07;
  scene.add(sea);
  tickers.push((t) => { seaU.t.value = t; });

  // ---- faraway peaks and clouds ----
  [{ r: 24, h: 3.4, c: '#8fb4d6', k: 0.55 }, { r: 18, h: 2, c: '#6f9cc4', k: 0.4 }].forEach(({ r, h, c, k }, li) => {
    const pos: number[] = [], cols: number[] = [], idx: number[] = [], N = 180;
    const near = col(c), far = col('#ffe2c4');
    for (let q = 0; q <= N; q++) {
      const a = (q / N) * Math.PI * 2, n = vnoise(Math.cos(a) * 5 + li * 9, Math.sin(a) * 5, 2) * 0.7 + vnoise(Math.cos(a) * 14, Math.sin(a) * 14 + li * 5, 7) * 0.3;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, up = Math.max(0.1, (n - 0.25) * h * 1.7);
      pos.push(x, -0.3, z, x, up, z);
      const base = near.clone().lerp(far, 0.75), tip = near.clone().lerp(far, 1 - k - 0.25);
      cols.push(base.r, base.g, base.b, tip.r, tip.g, tip.b);
      if (q < N) idx.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, depthWrite: false }));
    m.renderOrder = -9 + li;
    scene.add(m);
  });
  {
    const bank = new THREE.Group();
    for (let k = 0; k < 13; k++) {
      const a = (k / 13) * Math.PI * 2 + rnd() * 0.3, y = 3 + rnd() * 6, size = 1.4 + rnd() * 1.4;
      for (let q = 0; q < 5; q++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
        s.position.set(Math.cos(a + (q - 2) * 0.05 * size) * 17, y + (q % 2) * 0.25 * size, Math.sin(a + (q - 2) * 0.05 * size) * 17);
        s.scale.set(size * 2.2, size * (0.8 + rnd() * 0.5), 1);
        s.renderOrder = -6;
        bank.add(s);
      }
    }
    scene.add(bank);
    tickers.push((t) => { bank.rotation.y = t * 0.004; });
  }

  // ---- the mountain ----
  const { r: gridR, crest } = heights();
  const W = COLS + 1, count = (ROWS + 1) * W + 1;
  const pos = new Float32Array(count * 3), idx: number[] = [];
  for (let i = 0; i <= ROWS; i++) {
    for (let j = 0; j <= COLS; j++) {
      const k = i * W + j, a = (j / COLS) * Math.PI * 2;
      pos.set([gridR[k] * Math.cos(a), (i / ROWS) * TOP * HS, gridR[k] * Math.sin(a)], k * 3);
      if (i < ROWS && j < COLS) idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
      if (i === ROWS && j < COLS) idx.push(k, count - 1, k + 1);
    }
  }
  pos.set([0, HS * 0.992, 0], (count - 1) * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const nrm = geo.getAttribute('normal') as THREE.BufferAttribute;
  // close the seam where the two edges of the wrap meet
  for (let i = 0; i <= ROWS; i++) {
    const A = i * W, B = A + COLS, n = new V3(nrm.getX(A) + nrm.getX(B), nrm.getY(A) + nrm.getY(B), nrm.getZ(A) + nrm.getZ(B)).normalize();
    nrm.setXYZ(A, n.x, n.y, n.z);
    nrm.setXYZ(B, n.x, n.y, n.z);
  }

  // Two paint jobs per spot, resting and alive. The ground blends between them.
  const REST = ['#a59a5e', '#a98d60', '#8d8f94', '#a9b9cc', '#b4c0cf'].map(col);
  const LIVE = ['#5fb544', '#86ad3f', '#8e9a83', '#f6fbff', '#fff6e2'].map(col);
  const MEADOW = col('#9fd257'), SOIL = col('#b0703f'), ROCK = col('#8d8278'), ALPINE = col('#6fa657'), SNOW = col('#f8fbff'), ICE = col('#a9c4e4');
  const rest = new Float32Array(count * 3), alive = new Float32Array(count * 3);
  {
    const A = new THREE.Color(), B = new THREE.Color();
    for (let k = 0; k < count; k++) {
      const h = pos[k * 3 + 1] / HS, a = Math.atan2(pos[k * 3 + 2], pos[k * 3]), b = bandOf(h);
      const n = vnoise(Math.cos(a) * 6 + 3, Math.sin(a) * 6 + 9, h * 16), fine = vnoise(Math.cos(a) * 26, Math.sin(a) * 26, h * 60);
      A.copy(REST[b]); B.copy(LIVE[b]);
      const g = GATES[b], below = GATES[b - 1], jag = (n - 0.5) * 0.03;
      if (g !== undefined) { const t = step01(g - 0.02, g + 0.02, h + jag) ; A.lerp(REST[b + 1], t); B.lerp(LIVE[b + 1], t); }
      if (below !== undefined) { const t = 1 - step01(below - 0.02, below + 0.02, h + jag); A.lerp(REST[b - 1], t); B.lerp(LIVE[b - 1], t); }
      if (b === 0) B.lerp(MEADOW, step01(0.45, 0.8, n) * 0.8);
      if (b === 1) { const row = step01(0.1, 0.9, Math.sin(h * 230)); A.lerp(SOIL, row * 0.3); B.lerp(SOIL, row * 0.55); }
      if (b === 2) B.lerp(ALPINE, step01(0.4, 0.75, n) * (1 - step01(0.52, 0.66, h)));
      const steep = 1 - Math.max(0, nrm.getY(k));
      const bare = step01(b === 3 ? 0.72 : 0.6, 0.92, steep) * (b < 2 ? 0.55 : 0.75);
      A.lerp(ROCK, bare); B.lerp(ROCK, bare);
      // snow starts in patches on the upper ridge and covers the summit
      const snow = step01(0.6, 0.72, h + (n - 0.5) * 0.16) * (steep > 0.8 ? 0.75 : 1);
      A.lerp(ICE, snow * 0.7); B.lerp(SNOW, snow);
      const shade = (0.8 + (k < crest.length ? crest[k] : 0.5) * 0.3) * (0.9 + fine * 0.2);
      A.multiplyScalar(shade); B.multiplyScalar(shade);
      rest.set([A.r, A.g, A.b], k * 3);
      alive.set([B.r, B.g, B.b], k * 3);
    }
  }
  const paint = new Float32Array(count * 3);
  const lifeFrom = new Float32Array(count), lifeTo = new Float32Array(count), lifeNow = new Float32Array(count);
  geo.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  const spot = new V3();
  const lifeOn = (k: number, s: Progress) => {
    spot.fromArray(pos, k * 3);
    const h = spot.y / HS, b = bandOf(h);
    let v = lifeAt(spot, b, s);
    // blend across the gates so no hard line shows between two levels
    for (const o of [b - 1, b]) {
      const g = GATES[o];
      if (g === undefined || Math.abs(h - g) > 0.025) continue;
      const lower = lifeAt(spot, o, s), upper = lifeAt(spot, o + 1, s);
      v = mix(lower, upper, step01(g - 0.025, g + 0.025, h));
    }
    return v;
  };
  growers.push({
    aim: (s, first) => { for (let k = 0; k < count; k++) { lifeTo[k] = lifeOn(k, s); lifeFrom[k] = first ? lifeTo[k] : lifeNow[k]; } },
    show: (u) => {
      for (let k = 0; k < count; k++) {
        const v = (lifeNow[k] = lifeFrom[k] + (lifeTo[k] - lifeFrom[k]) * u);
        for (let c = k * 3; c < k * 3 + 3; c++) paint[c] = rest[c] + (alive[c] - rest[c]) * v;
      }
      geo.getAttribute('color').needsUpdate = true;
    },
  });
  const mountain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mountain.castShadow = mountain.receiveShadow = true;
  scene.add(mountain);

  // ---- the shore the mountain stands on ----
  const shoreR = (a: number) => 1.86 + 0.09 * Math.sin(3 * -a) + 0.06 * Math.sin(7 * -a + 1);
  const shoreAt = (t: number, a: number) => {
    const r0 = radius(0) * 0.9, r = mix(r0, shoreR(a) + 0.06, t);
    return new V3(r * Math.cos(a), 0.03 - 0.12 * step01(0.35, 1, t) + (vnoise(Math.cos(a) * r * 4, Math.sin(a) * r * 4, 3) - 0.5) * 0.05 * (1 - t), r * Math.sin(a));
  };
  {
    const R = 12, N = 160, p: number[] = [], id: number[] = [], from: number[] = [], to: number[] = [];
    const SAND = col('#ecd9a6'), a0 = col('#a59a5e'), b0 = col('#6fbf4a');
    for (let i = 0; i <= R; i++) {
      for (let j = 0; j <= N; j++) {
        const a = (j / N) * Math.PI * 2, t = i / R, v = shoreAt(t, a), sand = step01(0.55, 0.78, t + (vnoise(Math.cos(a) * 5, Math.sin(a) * 5, t * 5) - 0.5) * 0.2);
        p.push(v.x, v.y, v.z);
        from.push(...a0.clone().lerp(SAND, sand).toArray());
        to.push(...b0.clone().lerp(MEADOW, vnoise(v.x * 5, v.z * 5, 1)).lerp(SAND, sand).toArray());
        if (i < R && j < N) { const k = i * (N + 1) + j; id.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
      }
    }
    const g = new THREE.BufferGeometry(), c = new Float32Array(p.length);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setIndex(id);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    scene.add(m);
    dial((s) => 0.4 + 0.6 * stageLife(0, s), (v) => {
      for (let k = 0; k < c.length; k++) c[k] = mix(from[k], to[k], v);
      g.getAttribute('color').needsUpdate = true;
    });
  }

  // ---- the trail: a footpath all the way up, lit as far as you have walked ----
  const trailAt = TRAIL.map((q) => surf(q.h, q.a));
  const onTrail = (p: THREE.Vector3, d: number) => trailAt.some((q) => q.distanceToSquared(p) < d * d);
  const ribbon = (width: number, lift: number) => {
    const p: number[] = [], id: number[] = [];
    TRAIL.forEach((q, i) => {
      const A = TRAIL[Math.max(0, i - 1)], B = TRAIL[Math.min(TRAIL.length - 1, i + 1)], r = radius(q.h);
      const along = (B.a - A.a) * r, up = (B.h - A.h) * HS, len = Math.hypot(along, up) || 1;
      const w = width * mix(1, 0.6, step01(0.5, 0.95, q.h));
      for (const side of [-1, 1]) {
        const v = surf(q.h + (side * w * along) / len / HS, q.a - (side * w * up) / len / Math.max(r, 0.1), lift);
        p.push(v.x, v.y + lift * 0.6, v.z);
      }
      if (i < TRAIL.length - 1) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(id);
    return g;
  };
  scene.add(new THREE.Mesh(ribbon(0.026, 0.01), new THREE.MeshBasicMaterial({ color: '#8f7349', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })));
  scene.add(new THREE.Mesh(ribbon(0.02, 0.013), new THREE.MeshBasicMaterial({ color: '#e6cf9c', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 })));
  const lit = [
    new THREE.Mesh(ribbon(0.021, 0.017), new THREE.MeshBasicMaterial({ color: '#fffbe6', side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -80 })),
    new THREE.Mesh(ribbon(0.05, 0.02), new THREE.MeshBasicMaterial({ color: '#ffd76a', side: THREE.DoubleSide, transparent: true, opacity: 0.38, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60 })),
  ];
  lit.forEach((m, i) => { m.renderOrder = i ? 1 : 2; scene.add(m); });
  dial((s) => s.current, (v) => lit.forEach((m) => m.geometry.setDrawRange(0, Math.round(v * TRAIL_STEPS) * 6)));

  // ---- things that grow ----
  const dummy = new THREE.Object3D();
  const plant = (geometry: THREE.BufferGeometry, material: THREE.Material, items: Item[], shadow = true, colors?: string[]) => {
    const m = new THREE.InstancedMesh(geometry, material, items.length);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    m.frustumCulled = false;
    if (colors) items.forEach((_, i) => m.setColorAt(i, col(colors[i % colors.length])));
    scene.add(m);
    growers.push({
      aim: (s, first) => items.forEach((it) => {
        const now = step01(it.at, it.at + 0.22, lifeAt(it.p, it.si, s));
        it.from = first ? now : it.to;
        it.to = now;
      }),
      show: (u) => {
        items.forEach((it, i) => {
          // each plant springs up at its own moment, with a small overshoot
          const w = clamp(u * 1.6 - (it.ry / 6.3) * 0.6), pop = it.to > it.from ? Math.sin(w * Math.PI) * 0.18 : 0;
          dummy.position.copy(it.p);
          dummy.rotation.set(it.tilt, it.ry, it.tilt * 0.6);
          dummy.scale.setScalar(Math.max(0.0001, it.s * (mix(it.from, it.to, w) + pop)));
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      },
    });
    return m;
  };
  /** Scatter spots over a band, keeping the trail clear. `at` is how alive a spot must be before it grows. */
  const spots = (n: number, h0: number, h1: number, size: [number, number], at: [number, number], clear = 0.07, tilt = 0): Item[] => {
    const out: Item[] = [];
    for (let tries = 0; out.length < n && tries < n * 20; tries++) {
      // more ground lower down, so more plants there
      const h = mix(h0, h1, 1 - Math.sqrt(rnd())), a = rnd() * Math.PI * 2, p = surf(h, a, -0.006);
      if (onTrail(p, clear) || (h < 0.26 && Math.abs(((a - FALL_A + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.1)) continue;
      out.push({ p, si: bandOf(h), s: mix(size[0], size[1], rnd()), ry: rnd() * 6.28, tilt: tilt * (rnd() - 0.5), at: mix(at[0], at[1], rnd()), from: 0, to: 0 });
    }
    return out;
  };
  const lambert = (color: string, flatShading = true) => new THREE.MeshLambertMaterial({ color, flatShading });
  const up = <T extends THREE.BufferGeometry>(g: T, y: number) => { g.translate(0, y, 0); return g; };
  const ALWAYS: [number, number] = [-0.3, -0.25]; // there from the first day

  // Garden: leafy trees, cypresses, blossom trees, grass and flowers
  const FALL_A = (NODES[2].a + NODES[3].a) / 2;
  {
    const beach: Item[] = [];
    for (let k = 0; k < 46; k++) {
      const a = rnd() * Math.PI * 2, p = shoreAt(0.18 + rnd() * 0.42, a);
      if (Math.abs(((a - FALL_A + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.14) continue;
      beach.push({ p, si: 0, s: 0.8 + rnd() * 0.7, ry: rnd() * 6.28, tilt: 0, at: rnd() < 0.5 ? -0.3 : 0.2 + rnd() * 0.5, from: 0, to: 0 });
    }
    const leafy = [...spots(105, 0, 0.215, [0.75, 1.4], [0.05, 0.75], 0.085), ...beach];
    plant(up(new THREE.CylinderGeometry(0.006, 0.01, 0.06, 6), 0.03), lambert('#8a5f3a'), leafy);
    plant(up(new THREE.IcosahedronGeometry(0.044, 1), 0.085), lambert('#ffffff'), leafy, true, ['#4fae4a', '#6cc24f', '#3f9d56', '#86cf55']);
    plant(new THREE.IcosahedronGeometry(0.031, 1).translate(0.028, 0.068, 0.012), lambert('#ffffff'), leafy, true, ['#62bd4f', '#7fce58', '#4dab5b', '#97da62']);
    const tall = spots(46, 0, 0.215, [0.7, 1.25], [0, 0.6]);
    plant(up(new THREE.ConeGeometry(0.024, 0.13, 8), 0.075), lambert('#ffffff'), tall, true, ['#2f8f56', '#3b9f5c', '#2b7f52']);
    const blossom = spots(48, 0.01, 0.215, [0.75, 1.2], [0.3, 0.78], 0.085);
    plant(up(new THREE.CylinderGeometry(0.005, 0.009, 0.06, 6), 0.03), lambert('#7a5341'), blossom);
    plant(up(new THREE.IcosahedronGeometry(0.042, 1), 0.08), lambert('#ffffff'), blossom, true, ['#ffb3d6', '#ffd3e6', '#ff9ac8']);
    plant(up(new THREE.ConeGeometry(0.008, 0.026, 4), 0.01), lambert('#ffffff'), spots(1100, 0, 0.22, [0.7, 1.5], [0.05, 0.8], 0.035, 0.5), false, ['#7ccf4d', '#58b34a', '#a4dd62']);
    plant(up(new THREE.IcosahedronGeometry(0.0085, 0), 0.014), lambert('#ffffff'), spots(900, 0, 0.22, [0.8, 1.6], [0.25, 0.85], 0.034), false, ['#ff7fc4', '#ffd84f', '#ffffff', '#b98aff', '#ff8a5c']);
  }

  // Waterfall: runs from the vineyard down to the sea, fuller with every Garden lesson
  {
    const p: number[] = [], uv: number[] = [], id: number[] = [], N = 44;
    for (let i = 0; i <= N; i++) {
      const t = i / N, h = mix(0.27, 0, Math.min(1, t / 0.8)), wob = Math.sin(t * 9) * 0.025, w = mix(0.022, 0.062, t);
      for (const side of [-1, 1]) {
        const a = FALL_A + wob + (side * w) / 1.2;
        const v = t <= 0.8 ? surf(h, a, 0.012) : shoreAt((t - 0.8) / 0.2, a);
        if (t > 0.8) {
          const foot = surf(0, a, 0.012), r0 = radius(0) * 0.9;
          v.lerpVectors(foot, v, step01(0.8, 0.9, t));
          const ground = shoreAt((Math.hypot(v.x, v.z) - r0) / (shoreR(a) + 0.06 - r0), a).y;
          v.y = Math.max(ground, -0.066, foot.y * (1 - step01(0.8, 0.84, t))) + 0.014;
        }
        p.push(v.x, v.y, v.z);
        uv.push((side + 1) / 2, t);
      }
      if (i < N) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry(), u = { t: { value: 0 }, flow: { value: 0 } };
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(id);
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `precision highp float; uniform float t; uniform float flow; varying vec2 vU;
        void main(){ float x = abs(vU.x - 0.5) * 2.0; float edge = mix(0.3, 0.95, flow);
          float s = sin(vU.x*34.0 + sin(vU.y*22.0 - t*5.0)*1.6) * 0.5 + 0.5; float f = sin(vU.y*60.0 - t*9.0 + sin(vU.x*17.0)*3.0) * 0.5 + 0.5;
          vec3 c = mix(vec3(0.36,0.74,0.92), vec3(1.0), smoothstep(0.45, 1.0, s*0.55 + f*0.45));
          float a = (1.0 - smoothstep(edge - 0.25, edge, x)) * mix(0.55, 0.95, flow) * smoothstep(0.0, 0.05, vU.y) * (1.0 - smoothstep(0.93, 1.0, vU.y));
          gl_FragColor = vec4(c, a); }`,
    })));
    dial((s) => 0.1 + 0.9 * stageLife(0, s), (v) => { u.flow.value = v; });
    const foot = surf(0, FALL_A, 0.05);
    const spray = Array.from({ length: 5 }, (_, k) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffffff', transparent: true, depthWrite: false, opacity: 0 }));
      s.userData.k = k;
      scene.add(s);
      return s;
    });
    tickers.push((t) => {
      u.t.value = t;
      spray.forEach((s) => {
        const ph = (t * 0.45 + s.userData.k / 5) % 1;
        s.position.set(foot.x + Math.sin(s.userData.k * 9) * 0.05, 0.03 + ph * 0.1, foot.z + Math.cos(s.userData.k * 7) * 0.05);
        s.scale.setScalar(0.08 + ph * 0.14);
        s.material.opacity = 0.5 * u.flow.value * (1 - ph);
      });
    });
  }

  // Vineyard: rows of vines that leaf out and fruit, and a stone cottage
  {
    const vines: Item[] = [], stakes: Item[] = [], fruit: Item[] = [];
    for (let row = 0; row < 8; row++) {
      const h = GATES[0] + 0.028 + (row / 7) * (GATES[1] - GATES[0] - 0.055), n = Math.floor((radius(h) * Math.PI * 2) / 0.042);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        if (Math.sin(a * 5 + row * 1.7) < -0.72) continue; // gaps to walk through
        const p = surf(h, a, 0.002);
        if (onTrail(p, 0.05)) continue;
        const at = 0.1 + rnd() * 0.5, base = { p, si: 1, ry: rnd() * 6.28, tilt: 0, from: 0, to: 0 };
        vines.push({ ...base, s: 0.8 + rnd() * 0.45, at });
        if (k % 3 === 0) stakes.push({ ...base, s: 1, at: ALWAYS[0] });
        if (rnd() < 0.75) fruit.push({ ...base, p: p.clone().add(new V3(Math.cos(a) * 0.02, 0.016, Math.sin(a) * 0.02)), s: 0.8 + rnd() * 0.6, at: 0.45 + rnd() * 0.32 });
      }
    }
    plant(up(new THREE.BoxGeometry(0.005, 0.05, 0.005), 0.025), lambert('#94704a'), stakes);
    plant(up(new THREE.IcosahedronGeometry(0.02, 0), 0.034), lambert('#ffffff'), vines, true, ['#7fbf3f', '#96cc46', '#69ab3c', '#b4d64e']);
    plant(new THREE.IcosahedronGeometry(0.0085, 0), lambert('#ffffff'), fruit, false, ['#8b3fd0', '#a855e6', '#6f2fb8']);
    const home = new THREE.Group(), a = NODES[8].a + 0.2, h = 0.4, p = surf(h, a, -0.01);
    const walls = new THREE.Mesh(up(new THREE.BoxGeometry(0.1, 0.07, 0.075), 0.02), lambert('#f1e2c4'));
    const roof = new THREE.Mesh(up(new THREE.ConeGeometry(0.085, 0.05, 4).rotateY(Math.PI / 4), 0.08), lambert('#c8643c'));
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.036, 0.002).translate(0, 0.012, 0.039), new THREE.MeshBasicMaterial({ color: '#ffd977' }));
    home.add(walls, roof, door);
    home.position.copy(p);
    home.rotation.y = Math.PI / 2 - a;
    home.traverse((o) => { o.castShadow = true; });
    scene.add(home);
  }

  // Ridge: pines, boulders and alpine flowers
  {
    const rocks = [...spots(150, GATES[1] + 0.01, 0.7, [0.45, 1.5], ALWAYS, 0.06, 3), ...spots(30, 0.02, GATES[1], [0.4, 0.9], ALWAYS, 0.07, 3)];
    plant(new THREE.DodecahedronGeometry(0.03, 0), lambert('#ffffff'), rocks, true, ['#a39a90', '#8f8a88', '#b5aca0']);
    const pines = [...spots(46, GATES[1] + 0.005, 0.62, [0.7, 1.2], ALWAYS, 0.065), ...spots(120, GATES[1] + 0.005, 0.64, [0.7, 1.35], [0.24, 0.8], 0.065)];
    plant(up(new THREE.ConeGeometry(0.026, 0.06, 7), 0.04), lambert('#ffffff'), pines, true, ['#2f7d55', '#3a8f5c', '#296f50']);
    plant(up(new THREE.ConeGeometry(0.019, 0.05, 7), 0.075), lambert('#ffffff'), pines, true, ['#3a8f60', '#48a068', '#33805a']);
    plant(up(new THREE.IcosahedronGeometry(0.008, 0), 0.01), lambert('#ffffff'), spots(200, GATES[1], 0.62, [0.7, 1.3], [0.35, 0.85], 0.034), false, ['#8fb7ff', '#ffffff', '#c79bff']);
  }

  // Summit: lanterns beside the trail, lit as you pass, and sparkling snow
  {
    const from = STAGE_OF.indexOf(3) - 1, posts: { p: THREE.Vector3; i: number }[] = [];
    for (let k = from * TRAIL_STEPS + 6; k < TRAIL.length - 4; k += 5) {
      const q = TRAIL[k];
      posts.push({ p: surf(q.h + 0.012, q.a, 0.002), i: k / TRAIL_STEPS });
    }
    const pole = new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 5), poleMat = lambert('#6d5a48');
    const lamps = posts.map(({ p, i }) => {
      const m = new THREE.Mesh(pole, poleMat);
      m.position.set(p.x, p.y + 0.025, p.z);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffc54a', transparent: true, depthWrite: false, fog: false }));
      s.position.set(p.x, p.y + 0.055, p.z);
      scene.add(m, s);
      return { s, i };
    });
    dial((s) => (s.done[s.done.length - 1] ? s.current + 1 : s.current), (v) => lamps.forEach(({ s, i }) => { const on = clamp((v - i) * 4); s.scale.setScalar(0.025 + on * 0.1); s.material.opacity = 0.35 + on * 0.65; }));
    const N = 90, sp = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) surf(mix(0.68, 0.96, rnd()), rnd() * 6.28, 0.012).toArray(sp, k * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const m = new THREE.PointsMaterial({ size: 0.026, map: glow, color: '#ffffff', transparent: true, depthWrite: false });
    scene.add(new THREE.Points(g, m));
    let amount = 0;
    dial((s) => (s.stageOpen[3] ? 0.5 + 0.5 * stageLife(3, s) : 0.15), (v) => { amount = v; });
    tickers.push((t) => { m.opacity = amount * (0.65 + 0.35 * Math.sin(t * 3)); });
  }

  // The cross at the peak, always turned toward you, with light coming down on it
  {
    const gold = new THREE.MeshBasicMaterial({ color: '#ffdf7a', fog: false }), edge = new THREE.MeshBasicMaterial({ color: '#c97a12', fog: false });
    const cross = new THREE.Group();
    const bar = (w: number, h: number, y: number) => {
      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, h + 0.012, 0.026), edge), front = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.034), gold);
      back.position.y = front.position.y = y;
      cross.add(back, front);
    };
    bar(0.032, 0.4, 0.2);
    bar(0.22, 0.032, 0.285);
    cross.position.y = HS - 0.04;
    scene.add(cross);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#fff0b8', transparent: true, depthWrite: false, fog: false }));
    halo.position.y = HS + 0.24;
    halo.renderOrder = -1;
    scene.add(halo);
    // soft rays fanning out behind the cross
    const rays = new THREE.Group(), rayMat = new THREE.MeshBasicMaterial({ color: '#fff3c8', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let k = 0; k < 12; k++) {
      const a0 = (k / 12) * Math.PI * 2, wide = 0.07 + (k % 3) * 0.03, len = k % 2 ? 2.4 : 3.4;
      const g = new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(Math.cos(a0 - wide) * len, Math.sin(a0 - wide) * len, 0), new V3(Math.cos(a0 + wide) * len, Math.sin(a0 + wide) * len, 0)]);
      rays.add(new THREE.Mesh(g, rayMat));
    }
    rays.children.forEach((r) => { r.renderOrder = -2; });
    rays.position.y = HS + 0.24;
    const spin = new THREE.Group();
    spin.position.y = 0;
    scene.add(rays);
    let whole = 0;
    dial((s) => s.done.filter(Boolean).length / s.done.length, (v) => { whole = v; });
    tickers.push((t, _dt, camA) => {
      cross.rotation.y = Math.PI / 2 - camA;
      rays.rotation.set(0, Math.PI / 2 - camA, t * 0.02);
      rayMat.opacity = 0.05 + whole * 0.1 + 0.015 * Math.sin(t * 0.8);
      halo.scale.setScalar(1.1 + whole * 0.7 + 0.05 * Math.sin(t * 1.5));
      halo.material.opacity = 0.75;
    });
  }

  // Beacon: a fire beside the cross that others can see from far away
  {
    const at = new V3().copy(surf(NODES[NODES.length - 1].h + 0.03, NODES[NODES.length - 1].a + 1.5, 0.01));
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.022, 0.04, 10), lambert('#b8854a'));
    bowl.position.copy(at);
    scene.add(bowl);
    let fire = 0;
    dial((s) => (s.stageOpen[4] ? 0.55 + 0.45 * stageLife(4, s) : 0), (v) => { fire = v; });
    const flames = Array.from({ length: 7 }, (_, k) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: k < 3 ? '#ff7a1f' : k < 5 ? '#ffb52e' : '#fff0b0', transparent: true, depthWrite: false, fog: false }));
      scene.add(s);
      return s;
    });
    const rings = [0, 1, 2].map((k) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 72), new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = at.y;
      m.userData.k = k / 3;
      scene.add(m);
      return m;
    });
    tickers.push((t) => {
      flames.forEach((f, k) => {
        f.position.set(at.x, at.y + 0.03 + k * 0.02 * fire, at.z);
        f.scale.setScalar(Math.max(0.0001, fire * (0.17 - k * 0.016) * (0.9 + 0.18 * Math.sin(t * 9 + k * 1.7))));
      });
      rings.forEach((r) => { const ph = (t * 0.2 + r.userData.k) % 1; r.scale.setScalar(0.2 + ph * 2.6); (r.material as THREE.MeshBasicMaterial).opacity = 0.5 * fire * (1 - ph); });
    });
  }

  // ---- birds over the Ridge, butterflies in the Garden ----
  const flyers = (n: number, size: number, colors: string[], flap: number, amount: (s: Progress) => number, path: (k: number, t: number, out: THREE.Vector3) => number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.35, 1, 0.1, 0.1], 3));
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), n * 2);
    m.frustumCulled = false;
    for (let k = 0; k < n; k++) { m.setColorAt(k * 2, col(colors[k % colors.length])); m.setColorAt(k * 2 + 1, col(colors[k % colors.length])); }
    scene.add(m);
    let shown = 0;
    dial(amount, (v) => { shown = v; });
    const d = new THREE.Object3D();
    d.rotation.order = 'YXZ';
    tickers.push((t) => {
      for (let k = 0; k < n; k++) {
        const face = path(k, t, d.position), wing = Math.sin(t * flap + k * 2) * 0.7 + 0.15, s = size * clamp(shown * n - k);
        for (const side of [0, 1]) {
          d.rotation.set(0, face + side * Math.PI, wing);
          d.scale.setScalar(Math.max(0.0001, s));
          d.updateMatrix();
          m.setMatrixAt(k * 2 + side, d.matrix);
        }
      }
      m.instanceMatrix.needsUpdate = true;
    });
  };
  flyers(7, 0.05, ['#ffffff', '#f4f8ff'], 6, (s) => (s.stageOpen[2] ? 0.3 + 0.7 * stageLife(2, s) : stageLife(1, s) * 0.3), (k, t, out) => {
    const a = t * (0.12 + k * 0.012) + k * 0.9, r = 0.95 + 0.12 * Math.sin(k * 5);
    out.set(Math.cos(a) * r, HS * (0.5 + 0.05 * (k % 4)) + Math.sin(t * 0.7 + k) * 0.05, Math.sin(a) * r);
    return -a;
  });
  const homes = Array.from({ length: 16 }, (_, k) => ({ h: 0.03 + rnd() * 0.16, a: NODES[k % 5].a + (rnd() - 0.5) * 0.7 })).map(({ h, a }) => surf(h, a, 0.07));
  flyers(16, 0.017, ['#ffb52e', '#ffffff', '#ff7fc4', '#8fd0ff'], 16, (s) => stageLife(0, s), (k, t, out) => {
    out.set(Math.sin(t * 0.8 + k * 3) * 0.06, Math.sin(t * 1.7 + k) * 0.025 + 0.02, Math.cos(t * 0.65 + k * 2) * 0.06).add(homes[k]);
    return t * 0.8 + k;
  });

  // ---- mist over areas that are not open yet; it lifts when you reach them ----
  for (let si = 1; si < 5; si++) {
    const lo = GATES[si - 1], hi = GATES[si] ?? 0.98;
    const veil = Array.from({ length: si === 4 ? 6 : 20 }, () => {
      const h = mix(lo + 0.02, hi, rnd()), wide = 0.35 + radius(h) * 0.6;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#f3f8ff', transparent: true, depthTest: false, depthWrite: false, fog: false }));
      s.scale.set(wide * (0.9 + rnd() * 0.5), wide * 0.42, 1);
      s.userData = { h, a: rnd() * 6.28, r: radius(h) + 0.12, sp: 0.012 + rnd() * 0.02 };
      scene.add(s);
      return s;
    });
    let thick = 0;
    dial(openness(si), (v) => { thick = 1 - v; veil.forEach((s) => { s.visible = thick > 0.01; }); });
    tickers.push((_t, dt, camA) => {
      if (thick <= 0.01) return;
      veil.forEach((s) => {
        const u = s.userData as { h: number; a: number; r: number; sp: number };
        u.a += u.sp * dt;
        const r = u.r + (1 - thick) * 0.5;
        s.position.set(Math.cos(u.a) * r, u.h * HS + (1 - thick) * 0.3, Math.sin(u.a) * r);
        s.material.opacity = 0.4 * thick * step01(-0.05, 0.5, Math.cos(u.a - camA)); // only the side facing you
      });
    });
  }

  // ---- overall mood ----
  dial((s) => s.done.filter(Boolean).length / s.done.length, (v) => {
    const at = (k: 'top' | 'mid' | 'low' | 'sea') => EARLY[k].clone().lerp(MORNING[k], v);
    skyU.top.value.copy(raw(at('top')));
    skyU.mid.value.copy(raw(at('mid')));
    skyU.low.value.copy(raw(at('low')));
    seaU.deep.value.copy(raw(at('sea')));
    seaU.haze.value.copy(raw(at('low').lerp(at('mid'), 0.6)));
    fog.color.copy(at('low').lerp(at('mid'), 0.4));
  });

  // ---- driving it ----
  let blend = 1, sunA = 99;
  const show = (u: number) => { growers.forEach((g) => g.show(u)); };
  const aim = (s: Progress, first = false) => { growers.forEach((g) => g.aim(s, first)); blend = first ? 1 : 0; show(first ? 1 : 0); };
  aim(start, true);

  return {
    /** Grow from what is on screen now to this progress. */
    grow: (s: Progress) => aim(s),
    growing: () => blend < 1,
    /** camA is the side of the mountain the camera is on. Returns true when shadows need redrawing. */
    tick: (t: number, dt: number, camA: number, eye: THREE.Vector3) => {
      let shadows = false;
      if (blend < 1) {
        blend = Math.min(1, blend + dt / GROW_SECONDS);
        show(blend * blend * (3 - 2 * blend));
        shadows = true;
      }
      const a = camA + 0.75;
      if (Math.abs(a - sunA) > 0.015) {
        sunA = a;
        sun.position.set(Math.cos(a) * 4, 5.2, Math.sin(a) * 4);
        shadows = true;
      }
      sky.position.copy(eye);
      tickers.forEach((f) => f(t, dt, camA));
      return shadows;
    },
  };
}
