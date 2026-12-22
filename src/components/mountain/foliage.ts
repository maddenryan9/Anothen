import * as THREE from 'three';

import { clamp, mix, seeded } from './terrain';

// Trees and vines, painted leaf by leaf into small textures when the map loads,
// then stood up as crossed cards. Real leaf edges for very few triangles.

export type Leafy = 'pine' | 'tree' | 'blossom' | 'vine';
const W = 96, H = 160;

function painter() {
  const data = new Uint8Array(W * H * 4);
  const dot = (x: number, y: number, r: number, c: [number, number, number], light: number) => {
    for (let j = Math.floor(y - r); j <= y + r; j++) {
      for (let i = Math.floor(x - r); i <= x + r; i++) {
        if (i < 1 || j < 0 || i >= W - 1 || j >= H - 1 || (i - x) ** 2 + (j - y) ** 2 > r * r) continue;
        const k = (j * W + i) * 4;
        for (let q = 0; q < 3; q++) data[k + q] = clamp(c[q] * light, 0, 255);
        data[k + 3] = 255;
      }
    }
  };
  const line = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, c: [number, number, number], light: number) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1;
    for (let i = 0; i <= n; i++) dot(mix(x0, x1, i / n), mix(y0, y1, i / n), mix(r0, r1, i / n), c, light);
  };
  return { data, dot, line };
}
const BARK: [number, number, number] = [84, 68, 54];

function paint(kind: Leafy) {
  const { data, dot, line } = painter(), rnd = seeded(kind.length * 13 + 5), cx = W / 2;
  if (kind === 'pine') {
    line(cx, 0, cx, H - 8, 2.4, 0.6, BARK, 0.8);
    for (let y = 16; y < H - 4; y += 2.1) {
      const t = y / H, reach = (1 - t) ** 0.85 * 44 + 2;
      for (const side of [-1, 1, -0.5, 0.5]) {
        const len = reach * Math.abs(side) * (0.6 + rnd() * 0.5), dir = Math.sign(side), drop = len * (0.2 + rnd() * 0.25);
        const n = Math.ceil(len / 1.6);
        for (let i = 0; i <= n; i++) {
          const f = i / n, x = cx + dir * len * f, yy = y - drop * f + f * f * len * 0.12, hang = (1 - f * 0.6) * 4.5;
          // lit on top of the branch and toward the light, dark inside
          line(x, yy, x + dir * 1.5, yy - hang * (0.5 + rnd() * 0.8), 0.8, 0.5, [70, 100, 72], 0.3 + f * 0.45 + rnd() * 0.2 - dir * 0.08);
          if (rnd() < 0.75) dot(x, yy + 0.4, 0.8, [104, 136, 88], 0.55 + f * 0.6 - dir * 0.14);
        }
      }
    }
  } else {
    const low = kind === 'vine', base = low ? 0 : 34, mid = low ? 84 : 96;
    if (!low) {
      line(cx, 0, cx - 1, 70, 3.6, 2, BARK, 0.9);
      for (let i = 0; i < 9; i++) line(cx, 40 + i * 5, cx + (rnd() - 0.5) * 64, 74 + rnd() * 56, 1.7, 0.5, BARK, 0.7);
    } else line(cx, 0, cx, 60, 3, 2, BARK, 0.8);
    // boughs at the back first, then the ones nearer you
    const boughs = Array.from({ length: low ? 46 : 38 }, () => {
      const a = rnd() * 6.283, q = Math.sqrt(rnd());
      return { x: cx + Math.cos(a) * q * (low ? 36 : 33), y: mid + Math.sin(a) * q * (low ? 58 : 46), r: 8 + rnd() * 8, z: rnd() };
    }).sort((a, b) => a.z - b.z);
    const leaves: [number, number, number][] = kind === 'blossom' ? [[236, 178, 204], [250, 216, 230], [214, 142, 178]] : [[112, 146, 64], [142, 172, 78], [90, 126, 58]];
    boughs.forEach((b) => {
      for (let i = 0; i < b.r * b.r * 0.95; i++) {
        const a = rnd() * 6.283, q = Math.sqrt(rnd()) * b.r, dx = Math.cos(a) * q * 1.15, dy = Math.sin(a) * q * 0.85;
        const sun = clamp(0.5 + (dy - dx * 0.55) / (b.r * 1.5)), high = clamp((b.y + dy - base) / (low ? 140 : 112));
        dot(b.x + dx, b.y + dy, 0.8 + rnd() * 0.8, leaves[Math.floor(rnd() * 3)], (0.24 + sun * 0.72 + rnd() * 0.16) * (0.55 + b.z * 0.25 + high * 0.3));
      }
    });
  }
  // Spread leaf color into the empty pixels so distant trees do not get dark outlines.
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
  for (let i = 0; i < data.length; i += 4) if (!data[i + 3]) { data[i] = r / n; data[i + 1] = g / n; data[i + 2] = b / n; }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export function foliageMaterial(kind: Leafy) {
  const m = new THREE.MeshLambertMaterial({ map: paint(kind), alphaTest: 0.36, side: THREE.DoubleSide });
  // Light both faces of a card the same way. By default the far face would turn black.
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  return m;
}

/** Crossed upright cards, `high` tall, lit as one rounded crown. */
export function cards(high: number, wide: number, planes = 3) {
  const p: number[] = [], uv: number[] = [], nr: number[] = [], id: number[] = [];
  for (let k = 0; k < planes; k++) {
    const a = (k / planes) * Math.PI, x = Math.cos(a) * wide * 0.5, z = Math.sin(a) * wide * 0.5, o = k * 4;
    p.push(-x, 0, -z, x, 0, z, -x, high, -z, x, high, z);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    for (let i = 0; i < 4; i++) nr.push(0, 1, 0);
    id.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
  g.setIndex(id);
  return g;
}
