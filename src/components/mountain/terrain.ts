import * as THREE from 'three';

import { LESSONS, STAGES } from '@/content';

// The shape of the Journey mountain: how high and how wide it is, where each
// stage sits on it, and where every lesson's checkpoint stands.
// Positions are (h, a): h is height from 0 (shore) to 1 (peak), a is the angle
// around the mountain.

export const HS = 2.8; // height of the peak in world units
export const GATES = [0.22, 0.44, 0.72, 0.9]; // where one stage ends and the next begins
const BANDS: [number, number][] = [[0.035, 0.185], [0.255, 0.405], [0.47, 0.685], [0.76, 0.85], [0.935, 0.935]];

export const STAGE_OF = LESSONS.map((l) => STAGES.findIndex((s) => s.id === l.stage));
export const bandOf = (h: number) => { const i = GATES.findIndex((g) => h < g); return i < 0 ? GATES.length : i; };
export const bandMid = (si: number) => (BANDS[si][0] + BANDS[si][1]) / 2;
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const step01 = (lo: number, hi: number, x: number) => { const t = clamp((x - lo) / (hi - lo)); return t * t * (3 - 2 * t); };

/** Radius of the mountain at a height, before any crags: a wide foot and a steep peak. */
export const radius = (h: number) => 0.05 + 1.34 * Math.pow(Math.max(0, 1 - h), 1.16);

export function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

const hash3 = (x: number, y: number, z: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Smooth 3D value noise, 0..1. */
export function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), xf), mix(c(0, 1, 0), c(1, 1, 0), xf), yf),
    mix(mix(c(0, 0, 1), c(1, 0, 1), xf), mix(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
/** Ridged noise, 0..1. Sampled on a cylinder so it wraps around the mountain. */
function ridged(h: number, a: number) {
  let sum = 0, amp = 0.55, f = 1.6, norm = 0;
  for (let o = 0; o < 4; o++) {
    const n = vnoise(Math.cos(a) * f + 11, Math.sin(a) * f + 5, h * f * 2.8 + o * 3.1);
    sum += (1 - Math.abs(n * 2 - 1)) ** 2 * amp;
    norm += amp; amp *= 0.5; f *= 2.1;
  }
  return sum / norm;
}
// Rolling meadows, a rugged ridge, a softer snowfield, quiet at the very top.
const crag = (h: number) => (h < 0.44 ? 0.12 + h * 0.3 : h < 0.72 ? 0.25 + (h - 0.44) * 1.1 : Math.max(0.06, 0.558 - (h - 0.72) * 2));

// The noise is slow, so it is worked out once on a grid and read back from there.
export const ROWS = 170, COLS = 240, TOP = 0.985;
// Big spurs and gullies running down from the summit, so the outline is a real mountain and not a cone.
const buttress = (h: number, a: number) => {
  const b = a + h * 0.7, spur = 1 - Math.abs(Math.sin(b * 2.5 + 0.6 + 0.5 * Math.sin(b * 2))), small = 1 - Math.abs(Math.sin(b * 5.5 + 2 * Math.sin(b)));
  return ((spur - 0.36) * 0.26 + (small - 0.36) * 0.09) * step01(0.02, 0.4, h) * (1 - step01(0.82, 0.97, h)) + 0.05 * Math.sin(a * 2 + 1);
};
let grid: { r: Float32Array; crest: Float32Array } | null = null;
export function heights() {
  if (grid) return grid;
  const r = new Float32Array((ROWS + 1) * (COLS + 1)), crest = new Float32Array(r.length);
  for (let i = 0; i <= ROWS; i++) {
    const h = (i / ROWS) * TOP;
    for (let j = 0; j <= COLS; j++) {
      const a = ((j % COLS) / COLS) * Math.PI * 2, n = ridged(h, a), k = i * (COLS + 1) + j;
      crest[k] = n;
      r[k] = radius(h) * (1 + buttress(h, a) + crag(h) * (n - 0.45));
    }
  }
  return (grid = { r, crest });
}
export function groundRadius(h: number, a: number) {
  const { r } = heights();
  const y = clamp(h / TOP) * ROWS, x = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * COLS;
  const i = Math.min(ROWS - 1, Math.floor(y)), j = Math.min(COLS - 1, Math.floor(x)), w = COLS + 1;
  return mix(mix(r[i * w + j], r[i * w + j + 1], x - j), mix(r[(i + 1) * w + j], r[(i + 1) * w + j + 1], x - j), y - i);
}
/** A point on the ground, pushed outward by `off`. */
export function surf(h: number, a: number, off = 0) {
  const r = groundRadius(h, a) + off;
  return new THREE.Vector3(r * Math.cos(a), h * HS, r * Math.sin(a));
}

/** Checkpoints wind up the mountain, about the same walk apart at every level. */
export const NODES = (() => {
  const out: { h: number; a: number }[] = [];
  let a = 0.4;
  STAGES.forEach((s, si) => {
    const [h0, h1] = BANDS[si], n = s.lessons.length;
    for (let q = 0; q < n; q++) {
      const h = n > 1 ? mix(h0, h1, q / (n - 1)) : h0;
      out.push({ h, a });
      a += Math.min(1, 0.46 / radius(h));
    }
  });
  return out;
})();

/** The trail between checkpoints, with a little wander so it reads as a footpath. */
export const TRAIL_STEPS = 18;
export const TRAIL = (() => {
  const out: { h: number; a: number }[] = [];
  for (let i = 0; i < NODES.length - 1; i++) {
    const A = NODES[i], B = NODES[i + 1];
    for (let s = 0; s < TRAIL_STEPS; s++) {
      const t = s / TRAIL_STEPS;
      out.push({ h: mix(A.h, B.h, t) + Math.sin(t * Math.PI * 2) * 0.008 * (i % 2 ? 1 : -1), a: mix(A.a, B.a, t) });
    }
  }
  out.push(NODES[NODES.length - 1]);
  return out;
})();
