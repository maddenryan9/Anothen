import { Platform } from 'react-native';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { cards, foliageMaterial } from './foliage';
import { detailTexture, groundMaterial } from './ground';
import { COLS, GATES, HS, NODES, ROWS, STAGE_OF, TOP, TRAIL, TRAIL_STEPS, bandOf, clamp, heights, mix, radius, seeded, step01, surf, vnoise } from './terrain';

// Everything on the mountain you can look at. The whole world is driven by how
// much of the journey is finished: ground turns green, trees and flowers grow,
// the waterfall runs, vines fruit, birds arrive, lanterns light and the beacon
// catches fire, area by area, around the lessons you have done.
// The mood is first light under a neon sky: dark like the rest of the app, with
// a strong side light so the ground always reads clearly.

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
  const tickers: ((t: number, dt: number, camA: number, eye: THREE.Vector3) => void)[] = [];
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

  const uD = { value: detailTexture() };

  // ---- light: it stays over your shoulder, so no side of the mountain is ever lost in the dark ----
  const hemi = new THREE.HemisphereLight('#a9d6d8', '#141f1c', 1.05);
  const sun = new THREE.DirectionalLight('#fbeed6', 4.4);
  sun.castShadow = true;
  const shadowSize = Platform.OS === 'web' ? 2048 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -2.1, right: 2.1, top: 2.1, bottom: -2.1, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.intensity = 0.8;
  sun.target.position.set(0, 1, 0);
  // neon edge light from behind
  const rim = new THREE.DirectionalLight('#8dff5a', 0.9);
  rim.target.position.set(0, 1.2, 0);
  scene.add(hemi, sun, sun.target, rim, rim.target);

  // ---- sky: night with a green glow at the start, a golden dawn by the end ----
  const NIGHT = { top: col('#01050a'), mid: col('#051a22'), low: col('#1d8a63'), sea: col('#020e13') };
  const DAWN = { top: col('#03101c'), mid: col('#0a2e3a'), low: col('#f0d070'), sea: col('#04181f') };
  // The sky and sea colors go straight to the screen, so they stay in display space.
  const raw = (c: THREE.Color) => { const k = c.clone().convertLinearToSRGB(); return new V3(k.r, k.g, k.b); };
  const skyU = { top: { value: new V3() }, mid: { value: new V3() }, low: { value: new V3() }, to: { value: new V3() }, t: { value: 0 }, uD };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `precision highp float; uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 to; uniform float t; uniform sampler2D uD; varying vec3 vP;
      void main(){ vec3 d = normalize(vP); float y = d.y, a = atan(d.z, d.x) / 6.28318;
        vec3 c = mix(mid, top, smoothstep(0.04, 0.5, y));
        // first light, strongest straight behind the mountain
        float ahead = max(0.0, dot(normalize(d.xz), to.xz));
        c = mix(c, low, exp(-max(y, 0.0) * 15.0) * (0.12 + 0.88 * pow(ahead, 14.0)));
        // thin high cloud catching the glow
        float cl = texture2D(uD, vec2(a * 4.0 + t * 0.0012, y * 2.6)).b * 0.6 + texture2D(uD, vec2(a * 9.0 - t * 0.002, y * 7.0)).b * 0.4;
        c = mix(c, mix(low, mid, 0.45), smoothstep(0.5, 0.85, cl) * 0.45 * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.12, 0.5, y)));
        // slow neon curtains
        float w = texture2D(uD, vec2(a * 3.0 + t * 0.002, 0.3)).b, r = texture2D(uD, vec2(a * 24.0 + t * 0.006, 0.6)).b;
        float y0 = y - 0.03 - w * 0.2, band = smoothstep(0.0, 0.03, y0) * exp(-max(0.0, y0) * 9.0);
        c += mix(vec3(0.35, 1.0, 0.45), vec3(0.75, 1.0, 0.25), w) * band * (0.15 + r) * 0.6;
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  const fog = new THREE.Fog('#0a2a2c', 3, 26);
  scene.fog = fog;
  {
    const N = 420, p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = rnd() * 6.283, y = 0.1 + rnd() * 0.85, q = Math.sqrt(1 - y * y) * 36;
      p.set([Math.cos(a) * q, y * 36, Math.sin(a) * q], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ size: 0.3, map: glow, color: '#f0fff4', transparent: true, depthWrite: false, fog: false, toneMapped: false });
    const stars = new THREE.Points(g, m);
    stars.renderOrder = -9;
    scene.add(stars);
    tickers.push((t, _dt, camA) => { skyU.t.value = t; skyU.to.value.set(-Math.cos(camA), 0, -Math.sin(camA)); m.opacity = 0.75 + 0.1 * Math.sin(t * 1.3); });
  }

  // ---- dark water that carries the glow of the horizon ----
  const seaU = { t: { value: 0 }, deep: { value: new V3() }, haze: { value: new V3() }, eye: { value: new V3() }, uD };
  const sea = new THREE.Mesh(new THREE.CircleGeometry(38, 48), new THREE.ShaderMaterial({
    fog: false, uniforms: seaU,
    vertexShader: 'varying vec3 vP; void main(){ vec4 q = modelMatrix * vec4(position,1.0); vP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `precision highp float; uniform float t; uniform vec3 deep; uniform vec3 haze; uniform vec3 eye; uniform sampler2D uD; varying vec3 vP;
      void main(){ vec2 p = vP.xz; float r = length(p), a = atan(-p.y, p.x);
        vec2 n = texture2D(uD, p * 0.35 + vec2(t * 0.006, t * 0.004)).rg + texture2D(uD, p * 1.1 - vec2(t * 0.012, t * 0.008)).rg - 1.0;
        float calm = 1.0 / (1.0 + r * 0.12);
        vec3 N = normalize(vec3(n.x * 0.9 * calm, 1.0, n.y * 0.9 * calm)), V = normalize(eye - vP);
        float fres = pow(1.0 - max(0.0, dot(N, V)), 4.0);
        float shore = 1.86 + 0.09*sin(3.0*a) + 0.06*sin(7.0*a+1.0);
        vec3 c = mix(deep * 2.4 + vec3(0.01, 0.07, 0.06), deep, smoothstep(shore - 0.05, shore + 0.5, r));
        c = mix(c, haze, clamp(fres * 0.7, 0.0, 0.4));
        c += haze * pow(max(0.0, dot(reflect(-V, N), normalize(vec3(-V.x, 0.24, -V.z)))), 60.0) * 0.45;
        float line = shore + 0.03 + 0.025 * sin(t * 0.7 + a * 9.0) + (n.x + n.y) * 0.1;
        c += vec3(0.55, 0.75, 0.7) * smoothstep(0.035, 0.0, abs(r - line)) * 0.4;
        c = mix(c, haze, smoothstep(12.0, 38.0, r) * 0.7);
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.07;
  scene.add(sea);
  tickers.push((t, _dt, _a, eye) => { seaU.t.value = t; seaU.eye.value.copy(eye); });

  // ---- faraway ranges, one behind the other in the haze ----
  const farLayers = [{ r: 30, h: 4.2, k: 0.4 }, { r: 24, h: 2.8, k: 0.2 }, { r: 18, h: 1.5, k: 0.05 }].map(({ r, h, k }, li) => {
    const p: number[] = [], id: number[] = [], N = 420;
    for (let q = 0; q <= N; q++) {
      const a = (q / N) * Math.PI * 2, at = (fq: number) => { const n = vnoise(Math.cos(a) * fq + li * 9, Math.sin(a) * fq, li * 3 + 2); return 1 - Math.abs(n * 2 - 1); };
      const up = Math.max(0.02, (at(3) * 0.5 + at(8) * 0.28 + at(20) * 0.14 + at(46) * 0.08 - 0.32) * h * 1.5);
      p.push(Math.cos(a) * r, -0.3, Math.sin(a) * r, Math.cos(a) * r, up, Math.sin(a) * r);
      if (q < N) id.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(id);
    const u = { haze: { value: new V3() }, dark: { value: new V3(0.012, 0.05, 0.06) } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, side: THREE.DoubleSide, depthWrite: false, fog: false,
      vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 haze; uniform vec3 dark; varying float y; void main(){ gl_FragColor = vec4(mix(dark, haze, ${k.toFixed(2)} + 0.4 * exp(-max(y, 0.0) * 1.6)), 1.0); }`,
    }));
    m.renderOrder = -8 + li;
    scene.add(m);
    return u;
  });

  // ---- the mountain ----
  const { r: gridR } = heights();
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
  const uGrow = { value: 1 };
  const groundMat = groundMaterial({ uD, uGrow });
  growers.push({ aim: () => {}, show: (u) => { uGrow.value = u; } });
  // How alive every corner of a mesh is. The shader slides from the old value to the new one.
  const living = (g: THREE.BufferGeometry, at: (k: number, s: Progress) => number) => {
    const n = g.getAttribute('position').count, from = new Float32Array(n), to = new Float32Array(n);
    g.setAttribute('aFrom', new THREE.BufferAttribute(from, 1));
    g.setAttribute('aTo', new THREE.BufferAttribute(to, 1));
    growers.push({
      aim: (s, first) => {
        for (let k = 0; k < n; k++) { const v = at(k, s), was = mix(from[k], to[k], uGrow.value); from[k] = first ? v : was; to[k] = v; }
        g.getAttribute('aFrom').needsUpdate = g.getAttribute('aTo').needsUpdate = true;
      },
      show: () => {},
    });
  };
  const spot = new V3();
  living(geo, (k, s) => {
    spot.fromArray(pos, k * 3);
    const h = spot.y / HS, b = bandOf(h);
    // blend across the gates so no hard line shows between two levels
    for (const o of [b - 1, b]) {
      const g = GATES[o];
      if (g !== undefined && Math.abs(h - g) <= 0.025) return mix(lifeAt(spot, o, s), lifeAt(spot, o + 1, s), step01(g - 0.025, g + 0.025, h));
    }
    return lifeAt(spot, b, s);
  });
  const mountain = new THREE.Mesh(geo, groundMat);
  mountain.castShadow = mountain.receiveShadow = true;
  scene.add(mountain);

  // ---- the shore the mountain stands on ----
  const shoreR = (a: number) => 1.86 + 0.09 * Math.sin(3 * -a) + 0.06 * Math.sin(7 * -a + 1);
  const shoreAt = (t: number, a: number) => {
    const r0 = radius(0) * 0.9, r = mix(r0, shoreR(a) + 0.06, t);
    return new V3(r * Math.cos(a), 0.03 - 0.12 * step01(0.35, 1, t) + (vnoise(Math.cos(a) * r * 4, Math.sin(a) * r * 4, 3) - 0.5) * 0.05 * (1 - t), r * Math.sin(a));
  };
  {
    const R = 14, N = 200, p: number[] = [], id: number[] = [];
    for (let i = 0; i <= R; i++) {
      for (let j = 0; j <= N; j++) {
        p.push(...shoreAt(i / R, (j / N) * Math.PI * 2).toArray());
        if (i < R && j < N) { const k = i * (N + 1) + j; id.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(id);
    g.computeVertexNormals();
    living(g, (_k, s) => 0.42 + 0.58 * stageLife(0, s));
    const m = new THREE.Mesh(g, groundMat);
    m.receiveShadow = true;
    scene.add(m);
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
  // worn into the ground: a narrow dirt path
  const dirt = new THREE.MeshLambertMaterial({ color: '#6e604c', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const path = new THREE.Mesh(ribbon(0.007, 0.005), dirt);
  path.geometry.computeVertexNormals();
  path.receiveShadow = true;
  scene.add(path);
  // the part you have walked: a line of light, brightest at its heart, flowing toward you
  const litGeo = ribbon(0.036, 0.012), litU = { t: { value: 0 } };
  {
    const side: number[] = [];
    TRAIL.forEach((_, i) => side.push(-1, i, 1, i));
    litGeo.setAttribute('uv', new THREE.Float32BufferAttribute(side, 2));
    const m = new THREE.Mesh(litGeo, new THREE.ShaderMaterial({
      uniforms: litU, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `precision highp float; uniform float t; varying vec2 vU;
        void main(){ float x = abs(vU.x), core = 1.0 - smoothstep(0.10, 0.17, x), halo = pow(1.0 - x, 2.6);
          float run = pow(0.5 + 0.5 * sin(vU.y * 0.55 - t * 2.4), 8.0);
          vec3 c = mix(vec3(0.42, 1.0, 0.38), vec3(0.93, 1.0, 0.55), core);
          gl_FragColor = vec4(c + run * core * 0.3, core * 0.95 + halo * (0.42 + run * 0.3)); }`,
    }));
    m.renderOrder = 1;
    scene.add(m);
    tickers.push((t) => { litU.t.value = t; });
  }
  dial((s) => s.current, (v) => litGeo.setDrawRange(0, Math.round(v * TRAIL_STEPS) * 6));

  // ---- things that grow ----
  const dummy = new THREE.Object3D();
  const plant = (geometry: THREE.BufferGeometry, material: THREE.Material, items: Item[], shadow = true, colors?: string[]) => {
    const m = new THREE.InstancedMesh(geometry, material, items.length);
    m.castShadow = shadow;
    m.receiveShadow = shadow && !(material as THREE.MeshLambertMaterial).alphaTest; // leaf cards would shade themselves
    m.frustumCulled = false;
    if (colors) items.forEach((_, i) => m.setColorAt(i, col(colors[i % colors.length])));
    scene.add(m);
    let placed = false;
    growers.push({
      aim: (s, first) => items.forEach((it) => {
        const now = step01(it.at, it.at + 0.22, lifeAt(it.p, it.si, s));
        it.from = first ? now : it.to;
        it.to = now;
      }),
      show: (u) => {
        items.forEach((it, i) => {
          if (placed && it.from === it.to) return; // only what is changing needs work
          // each plant springs up at its own moment, with a small overshoot
          const w = clamp(u * 1.6 - (it.ry / 6.3) * 0.6), pop = it.to > it.from ? Math.sin(w * Math.PI) * 0.18 : 0;
          dummy.position.copy(it.p);
          dummy.rotation.set(it.tilt, it.ry, it.tilt * 0.6);
          dummy.scale.setScalar(Math.max(0.0001, it.s * (mix(it.from, it.to, w) + pop)));
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
        });
        placed = true;
        m.instanceMatrix.needsUpdate = true;
      },
    });
    return m;
  };
  /** Scatter spots over a band, keeping the trail clear. `at` is how alive a spot must be before it grows. */
  const spots = (n: number, h0: number, h1: number, size: [number, number], at: [number, number], clear = 0.07, tilt = 0, grove?: (p: THREE.Vector3) => number): Item[] => {
    const out: Item[] = [];
    for (let tries = 0; out.length < n && tries < n * 30; tries++) {
      // more ground lower down, so more plants there
      const h = mix(h0, h1, 1 - Math.sqrt(rnd())), a = rnd() * Math.PI * 2, p = surf(h, a, -0.006);
      if (onTrail(p, clear) || (h < 0.26 && Math.abs(((a - FALL_A + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.1)) continue;
      if (grove && grove(p) < 0.3 + rnd() * 0.35) continue; // trees gather in groves
      out.push({ p, si: bandOf(h), s: mix(size[0], size[1], rnd()), ry: rnd() * 6.28, tilt: tilt * (rnd() - 0.5), at: mix(at[0], at[1], rnd()), from: 0, to: 0 });
    }
    return out;
  };
  const lambert = (color: string, flatShading = true) => new THREE.MeshLambertMaterial({ color, flatShading });
  // Foliage is shaded dark underneath and lighter on top, which stands in for light filtering through leaves.
  const leaf = new THREE.MeshLambertMaterial({ vertexColors: true });
  const up = <T extends THREE.BufferGeometry>(g: T, y: number) => { g.translate(0, y, 0); return g; };
  const ALWAYS: [number, number] = [-0.3, -0.25]; // there from the first day
  const shaded = (g: THREE.BufferGeometry, y0: number, y1: number, low = 0.35) => {
    const p = g.getAttribute('position'), c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(mix(low, 1.1, clamp((p.getY(i) - y0) / (y1 - y0))) * (0.85 + rnd() * 0.3), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  /** An uneven clump: a ball whose surface is pushed in and out. */
  const clump = (size: number, detail: number, rough: number, seed: number) => {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'), 0.001), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      spot.fromBufferAttribute(p, i);
      spot.multiplyScalar(size * (1 + (vnoise(spot.x * 2.3 + seed, spot.y * 2.3, spot.z * 2.3) - 0.5) * rough));
      p.setXYZ(i, spot.x, spot.y, spot.z);
    }
    g.computeVertexNormals();
    return g;
  };
  const pine = foliageMaterial('pine'), tree = foliageMaterial('tree'), bloom = foliageMaterial('blossom'), vine = foliageMaterial('vine');
  const wild = (n: number) => (p: THREE.Vector3) => vnoise(p.x * 4.5 + n, p.y * 4.5, p.z * 4.5 + n);

  // Garden: woodland, cypresses, blossom, grass, and flowers that glow in the half light
  const FALL_A = (NODES[2].a + NODES[3].a) / 2;
  {
    const beach: Item[] = [];
    for (let k = 0; k < 110; k++) {
      const a = rnd() * Math.PI * 2, p = shoreAt(0.05 + rnd() * 0.5, a);
      if (Math.abs(((a - FALL_A + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.1) continue;
      beach.push({ p, si: 0, s: 0.8 + rnd() * 0.8, ry: rnd() * 6.28, tilt: 0, at: rnd() < 0.5 ? -0.3 : 0.2 + rnd() * 0.5, from: 0, to: 0 });
    }
    const leafy = [...spots(620, 0, 0.215, [0.6, 1.5], [0.05, 0.78], 0.034, 0.12, wild(3)), ...beach];
    plant(cards(0.068, 0.056), tree, leafy, true, ['#ffffff', '#d8e6b8', '#b9cfa0', '#f3e9b4']);
    plant(cards(0.088, 0.042), pine, spots(300, 0, 0.215, [0.6, 1.4], [0, 0.7], 0.03, 0.06, wild(20)), true, ['#ffffff', '#cfe0c8', '#b4cbb8']);
    plant(cards(0.058, 0.05), bloom, spots(130, 0.01, 0.215, [0.6, 1.2], [0.3, 0.78], 0.034, 0.1, wild(9)), true, ['#ffffff', '#ffe0ee', '#f2c2d8']);
    plant(up(new THREE.ConeGeometry(0.0028, 0.016, 3), 0.006), lambert('#ffffff'), spots(2600, 0, 0.22, [0.6, 1.4], [0.05, 0.8], 0.016, 0.7), false, ['#6f9a35', '#4f7d2c', '#8bb043']);
    plant(up(clump(0.0034, 0, 0.6, 5), 0.008), new THREE.MeshBasicMaterial(), spots(1500, 0, 0.22, [0.6, 1.3], [0.25, 0.85], 0.018), false, ['#ff9bd0', '#ffd98a', '#f4fff0', '#c9ff5a', '#b9a2ff']);
  }

  // Waterfall: runs from the vineyard down to the sea, fuller with every Garden lesson
  {
    const p: number[] = [], uv: number[] = [], id: number[] = [], N = 44;
    for (let i = 0; i <= N; i++) {
      const t = i / N, h = mix(0.27, 0, Math.min(1, t / 0.8)), wob = Math.sin(t * 9) * 0.025, w = mix(0.012, 0.03, t);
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
    const g = new THREE.BufferGeometry(), u = { t: { value: 0 }, flow: { value: 0 }, uD };
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(id);
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `precision highp float; uniform float t; uniform float flow; uniform sampler2D uD; varying vec2 vU;
        void main(){ float x = abs(vU.x - 0.5) * 2.0;
          float a1 = texture2D(uD, vec2(vU.x * 0.16, vU.y * 1.6 - t * 0.17)).b, a2 = texture2D(uD, vec2(vU.x * 0.37 + 0.4, vU.y * 4.2 - t * 0.34)).b;
          float n = a1 * 0.55 + a2 * 0.45, edge = mix(0.35, 1.0, flow) - (a2 - 0.5) * 0.5;
          vec3 c = mix(vec3(0.05, 0.24, 0.27), vec3(0.86, 0.97, 0.95), smoothstep(0.38, 0.72, n));
          float a = (1.0 - smoothstep(edge - 0.3, edge, x)) * mix(0.6, 0.95, flow) * smoothstep(0.0, 0.05, vU.y) * (1.0 - smoothstep(0.93, 1.0, vU.y));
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
        s.position.set(foot.x + Math.sin(s.userData.k * 9) * 0.05, 0.03 + ph * 0.07, foot.z + Math.cos(s.userData.k * 7) * 0.05);
        s.scale.setScalar(0.06 + ph * 0.12);
        s.material.opacity = 0.28 * u.flow.value * (1 - ph);
      });
    });
  }

  // Vineyard: long terraced rows that leaf out and fruit, a stone farmhouse and lamps among the vines
  {
    const vines: Item[] = [], stakes: Item[] = [], fruit: Item[] = [], lamps: { p: THREE.Vector3; at: number }[] = [];
    for (let row = 0; row < 17; row++) {
      const h = GATES[0] + 0.02 + (row / 16) * (GATES[1] - GATES[0] - 0.045), n = Math.floor((radius(h) * Math.PI * 2) / 0.021);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        if (Math.sin(a * 5 + row * 0.5) < -0.8 || Math.sin(a * 11 + row * 1.7) < -0.96) continue; // lanes to walk through
        const p = surf(h, a, 0);
        if (onTrail(p, 0.024)) continue;
        const base = { p, si: 1, ry: rnd() * 6.28, tilt: 0, from: 0, to: 0 };
        vines.push({ ...base, s: 0.75 + rnd() * 0.5, at: 0.1 + rnd() * 0.5 });
        if (k % 4 === 0) stakes.push({ ...base, s: 1, at: ALWAYS[0] });
        if (rnd() < 0.4) fruit.push({ ...base, p: p.clone().add(new V3(Math.cos(a) * 0.0095, 0.008, Math.sin(a) * 0.0095)), s: 0.8 + rnd() * 0.5, at: 0.45 + rnd() * 0.32 });
        if (rnd() < 0.045) lamps.push({ p: p.clone().add(new V3(0, 0.032, 0)), at: rnd() });
      }
    }
    plant(up(new THREE.BoxGeometry(0.0018, 0.026, 0.0018), 0.013), lambert('#6d5a45'), stakes);
    plant(cards(0.027, 0.028, 2), vine, vines, true, ['#ffffff', '#dfe8a8', '#c3d69a', '#f0dc9c']);
    plant(clump(0.0034, 0, 0.3, 2), lambert('#ffffff', false), fruit, false, ['#7a4aa0', '#8f5ab5', '#633a86']);
    const lampPos = new Float32Array(lamps.length * 3);
    lamps.forEach(({ p }, i) => p.toArray(lampPos, i * 3));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(lampPos, 3));
    const m = new THREE.PointsMaterial({ size: 0.034, map: glow, color: '#ffcf7a', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    scene.add(new THREE.Points(g, m));
    dial((s) => (s.stageOpen[1] ? 0.12 + 0.88 * stageLife(1, s) : 0), (v) => { g.setDrawRange(0, Math.round(v * lamps.length)); });

    const home = new THREE.Group(), a = NODES[8].a + 0.2, h = 0.4, p = surf(h, a, -0.004);
    const stone = lambert('#a8987e'), tile = lambert('#7b4a35'), lightOn = new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false });
    const part = (g0: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g0, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; home.add(o); };
    const gable = (w: number, high: number, deep: number) => new THREE.CylinderGeometry(0.577, 0.577, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(w, high, deep);
    part(new THREE.BoxGeometry(0.054, 0.05, 0.032), stone, 0, 0.005, 0);
    part(gable(0.06, 0.02, 0.04), tile, 0, 0.036, 0);
    part(new THREE.BoxGeometry(0.024, 0.04, 0.026), stone, 0.036, 0, 0.002);
    part(gable(0.028, 0.015, 0.033), tile, 0.037, 0.025, 0.002);
    part(new THREE.BoxGeometry(0.005, 0.02, 0.006), stone, -0.018, 0.045, -0.004);
    [-0.017, -0.002, 0.013].forEach((x, i) => part(new THREE.BoxGeometry(0.0055, i === 1 ? 0.014 : 0.008, 0.001), lightOn, x, i === 1 ? 0.006 : 0.013, 0.0165));
    home.position.copy(p);
    home.rotation.y = Math.PI / 2 - a;
    scene.add(home);
  }

  // Ridge: boulders, a pine forest that thickens as you go, and small alpine flowers
  {
    const boulder = (seed: number) => { const g = clump(0.013, 1, 0.75, seed).toNonIndexed(); g.computeVertexNormals(); return shaded(g, -0.012, 0.012, 0.6); };
    const stones = [...spots(420, GATES[1] - 0.01, 0.76, [0.25, 1.5], ALWAYS, 0.026, 3), ...spots(170, 0, GATES[1], [0.25, 0.8], ALWAYS, 0.03, 3)];
    const mid = Math.floor(stones.length / 2);
    plant(boulder(4), leaf, stones.filter((_, i) => i < mid), true, ['#77736d', '#63615f', '#8a847b']);
    plant(boulder(31), leaf, stones.filter((_, i) => i >= mid), true, ['#6d6a66', '#807a72', '#5a5958']);
    const pines = [...spots(240, GATES[1] - 0.012, 0.64, [0.55, 1.2], ALWAYS, 0.03, 0.08, wild(31)), ...spots(900, GATES[1] - 0.012, 0.67, [0.5, 1.4], [0.2, 0.8], 0.03, 0.08, wild(31))];
    plant(cards(0.09, 0.042), pine, pines, true, ['#ffffff', '#cddccb', '#b2c6bd']);
    plant(up(clump(0.003, 0, 0.6, 5), 0.006), new THREE.MeshBasicMaterial(), spots(420, GATES[1], 0.6, [0.6, 1.2], [0.35, 0.85], 0.018), false, ['#9fc4ff', '#eaf6ff', '#c9ff5a']);
  }

  // Summit: lanterns beside the trail, lit as you pass, and sparkling snow
  {
    const from = STAGE_OF.indexOf(3) - 1, posts: { p: THREE.Vector3; i: number }[] = [];
    for (let k = from * TRAIL_STEPS + 6; k < TRAIL.length - 4; k += 5) {
      const q = TRAIL[k];
      posts.push({ p: surf(q.h + 0.012, q.a, 0.002), i: k / TRAIL_STEPS });
    }
    const pole = new THREE.CylinderGeometry(0.0012, 0.0016, 0.034, 5), poleMat = lambert('#4a4038');
    const lamps = posts.map(({ p, i }) => {
      const m = new THREE.Mesh(pole, poleMat);
      m.position.set(p.x, p.y + 0.017, p.z);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffc86a', transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
      s.position.set(p.x, p.y + 0.036, p.z);
      scene.add(m, s);
      return { s, i };
    });
    dial((s) => (s.done[s.done.length - 1] ? s.current + 1 : s.current), (v) => lamps.forEach(({ s, i }) => { const on = clamp((v - i) * 4); s.scale.setScalar(0.012 + on * 0.055); s.material.opacity = 0.2 + on * 0.8; }));
    const N = 90, sp = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) surf(mix(0.68, 0.96, rnd()), rnd() * 6.28, 0.012).toArray(sp, k * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const m = new THREE.PointsMaterial({ size: 0.012, map: glow, color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false });
    scene.add(new THREE.Points(g, m));
    let amount = 0;
    dial((s) => (s.stageOpen[3] ? 0.5 + 0.5 * stageLife(3, s) : 0.15), (v) => { amount = v; });
    tickers.push((t) => { m.opacity = amount * (0.65 + 0.35 * Math.sin(t * 3)); });
  }

  // The cross at the peak, always turned toward you, with light coming down on it
  {
    const gold = new THREE.MeshBasicMaterial({ color: '#fff4d2', fog: false, toneMapped: false }), edge = new THREE.MeshBasicMaterial({ color: '#ffb83d', fog: false, toneMapped: false });
    const cross = new THREE.Group();
    const bar = (w: number, h: number, y: number) => {
      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.007, h + 0.007, 0.012), edge), front = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.016), gold);
      back.position.y = front.position.y = y;
      cross.add(back, front);
    };
    bar(0.015, 0.34, 0.17);
    bar(0.17, 0.015, 0.245);
    cross.position.y = HS - 0.04;
    scene.add(cross);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffd98a', transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    halo.position.y = HS + 0.2;
    halo.renderOrder = -1;
    scene.add(halo);
    // a shaft of light coming down on it from above
    const beamU = { power: { value: 0 } };
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 5).translate(0, 2.5, 0), new THREE.ShaderMaterial({
      uniforms: beamU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'precision highp float; uniform float power; varying vec2 vU; void main(){ float x = abs(vU.x - 0.5) * 2.0 / mix(0.28, 1.0, vU.y); float a = pow(max(0.0, 1.0 - x), 2.2) * (1.0 - smoothstep(0.35, 1.0, vU.y)) * smoothstep(0.0, 0.03, vU.y); gl_FragColor = vec4(vec3(1.0, 0.88, 0.6), a * power); }',
    }));
    beam.position.y = HS - 0.05;
    beam.renderOrder = -2;
    scene.add(beam);
    let whole = 0;
    dial((s) => s.done.filter(Boolean).length / s.done.length, (v) => { whole = v; });
    tickers.push((t, _dt, camA) => {
      cross.rotation.y = Math.PI / 2 - camA;
      beam.rotation.y = Math.PI / 2 - camA;
      beamU.power.value = 0.22 + whole * 0.14 + 0.02 * Math.sin(t * 0.8);
      halo.scale.setScalar(0.7 + whole * 0.25 + 0.05 * Math.sin(t * 1.5));
      halo.material.opacity = 0.5 - whole * 0.2;
    });
  }

  // Beacon: a fire beside the cross that others can see from far away
  {
    const at = new V3().copy(surf(NODES[NODES.length - 1].h + 0.03, NODES[NODES.length - 1].a + 1.5, 0.01));
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.013, 0.024, 12), lambert('#5b5048', false));
    bowl.position.copy(at);
    scene.add(bowl);
    let fire = 0;
    dial((s) => (s.stageOpen[4] ? 0.55 + 0.45 * stageLife(4, s) : 0), (v) => { fire = v; });
    const flames = Array.from({ length: 7 }, (_, k) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: k < 3 ? '#ff7a1f' : k < 5 ? '#ffb52e' : '#fff0b0', transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
      scene.add(s);
      return s;
    });
    const rings = [0, 1, 2].map((k) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.988, 1, 96), new THREE.MeshBasicMaterial({ color: '#d9ff8a', toneMapped: false, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = at.y;
      m.userData.k = k / 3;
      scene.add(m);
      return m;
    });
    tickers.push((t) => {
      flames.forEach((f, k) => {
        f.position.set(at.x, at.y + 0.018 + k * 0.014 * fire, at.z);
        f.scale.setScalar(Math.max(0.0001, fire * (0.13 - k * 0.013) * (0.9 + 0.18 * Math.sin(t * 9 + k * 1.7))));
      });
      rings.forEach((r) => { const ph = (t * 0.2 + r.userData.k) % 1; r.scale.setScalar(0.2 + ph * 2.6); (r.material as THREE.MeshBasicMaterial).opacity = 0.5 * fire * (1 - ph); });
    });
  }

  // ---- birds over the Ridge, fireflies in the Garden ----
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
  flyers(7, 0.022, ['#c8d6d8', '#e6eeee'], 6, (s) => (s.stageOpen[2] ? 0.3 + 0.7 * stageLife(2, s) : stageLife(1, s) * 0.3), (k, t, out) => {
    const a = t * (0.12 + k * 0.012) + k * 0.9, r = 0.95 + 0.12 * Math.sin(k * 5);
    out.set(Math.cos(a) * r, HS * (0.5 + 0.05 * (k % 4)) + Math.sin(t * 0.7 + k) * 0.05, Math.sin(a) * r);
    return -a;
  });
  {
    const N = 90, p = new Float32Array(N * 3), from = Array.from({ length: N }, () => ({ at: surf(rnd() * 0.21, rnd() * 6.283, 0.02 + rnd() * 0.05), k: rnd() * 6.28 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ size: 0.022, map: glow, color: '#d4ff6a', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const swarm = new THREE.Points(g, m);
    swarm.frustumCulled = false;
    scene.add(swarm);
    dial((s) => 0.2 + 0.8 * stageLife(0, s), (v) => g.setDrawRange(0, Math.round(v * N)));
    tickers.push((t) => {
      from.forEach(({ at, k }, i) => { p[i * 3] = at.x + Math.sin(t * 0.5 + k * 3) * 0.03; p[i * 3 + 1] = at.y + Math.sin(t * 0.8 + k * 5) * 0.018; p[i * 3 + 2] = at.z + Math.cos(t * 0.45 + k * 2) * 0.03; });
      g.getAttribute('position').needsUpdate = true;
      m.opacity = 0.75 + 0.25 * Math.sin(t * 1.7);
    });
  }

  // ---- mist over areas that are not open yet; it lifts when you reach them ----
  for (let si = 1; si < 5; si++) {
    const lo = GATES[si - 1], hi = GATES[si] ?? 0.98;
    const veil = Array.from({ length: si === 4 ? 6 : 20 }, () => {
      const h = mix(lo + 0.02, hi, rnd()), wide = 0.35 + radius(h) * 0.6;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#9fc4bd', transparent: true, toneMapped: false, depthTest: false, depthWrite: false, fog: false }));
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
        s.material.opacity = 0.2 * thick * step01(-0.05, 0.5, Math.cos(u.a - camA)); // only the side facing you
      });
    });
  }

  // ---- overall mood ----
  dial((s) => s.done.filter(Boolean).length / s.done.length, (v) => {
    const at = (k: 'top' | 'mid' | 'low' | 'sea') => NIGHT[k].clone().lerp(DAWN[k], v * v);
    skyU.top.value.copy(raw(at('top')));
    skyU.mid.value.copy(raw(at('mid')));
    skyU.low.value.copy(raw(at('low')));
    seaU.deep.value.copy(raw(at('sea')));
    seaU.haze.value.copy(raw(at('low').lerp(at('mid'), 0.75)));
    farLayers.forEach((u) => u.haze.value.copy(raw(at('low').lerp(at('mid'), 0.4))));
    fog.color.copy(at('mid').lerp(at('low'), 0.25));
    sun.intensity = 4.2 + v * 0.9;
    rim.color.set('#8dff5a').lerp(col('#ffd27a'), v * 0.6);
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
      const a = camA + 0.95;
      if (Math.abs(a - sunA) > 0.015) {
        sunA = a;
        sun.position.set(Math.cos(a) * 4.6, 4.3, Math.sin(a) * 4.6);
        rim.position.set(Math.cos(camA - 2.3) * 4, 3, Math.sin(camA - 2.3) * 4);
        shadows = true;
      }
      sky.position.copy(eye);
      tickers.forEach((f) => f(t, dt, camA, eye));
      return shadows;
    },
  };
}
