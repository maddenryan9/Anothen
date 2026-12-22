import * as THREE from 'three';

import { GATES, HS } from './terrain';

// The look of the ground. Color, rock faces, snow and small bumps are worked out
// per pixel from one tiling noise texture, so it stays sharp when you zoom in
// without a heavier mesh or any image downloads.

/** A tiling 256px noise map. rg: slope of the bumps, b: height, a: fine grain. */
export function detailTexture() {
  const N = 256, lattice = new Float32Array(4096);
  let s = 11;
  for (let i = 0; i < lattice.length; i++) { s = (s * 16807) % 2147483647; lattice[i] = s / 2147483647; }
  const layer = (out: Float32Array, cells: number, amp: number, seed: number, ridge: boolean) => {
    const at = (x: number, y: number) => lattice[((x % cells) * 57 + (y % cells) * 131 + seed * 977) & 4095];
    for (let y = 0; y < N; y++) {
      const v = (y / N) * cells, yi = Math.floor(v), fy = v - yi, sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < N; x++) {
        const u = (x / N) * cells, xi = Math.floor(u), fx = u - xi, sx = fx * fx * (3 - 2 * fx);
        const a = at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx, b = at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx;
        const n = a * (1 - sy) + b * sy;
        out[y * N + x] += (ridge ? 1 - Math.abs(n * 2 - 1) : n) * amp;
      }
    }
  };
  const H = new Float32Array(N * N), G = new Float32Array(N * N);
  layer(H, 4, 0.34, 1, true); layer(H, 8, 0.26, 2, true); layer(H, 16, 0.17, 3, true); layer(H, 32, 0.12, 4, false); layer(H, 64, 0.07, 5, false); layer(H, 128, 0.04, 6, false);
  layer(G, 64, 0.5, 7, false); layer(G, 128, 0.5, 8, false);
  let lo = 9, hi = -9;
  for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); }
  const data = new Uint8Array(N * N * 4), px = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x, r = y * N + ((x + 1) % N), l = y * N + ((x + N - 1) % N), u = ((y + 1) % N) * N + x, d = ((y + N - 1) % N) * N + x;
      data.set([px(0.5 + (H[r] - H[l]) * 4), px(0.5 + (H[u] - H[d]) * 4), px((H[i] - lo) / (hi - lo)), px(G[i])], i * 4);
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const f = (n: number) => n.toFixed(5);
const rgb = (hex: string) => { const c = new THREE.Color(hex); return `vec3(${f(c.r)},${f(c.g)},${f(c.b)})`; };

export type GroundUniforms = { uD: { value: THREE.Texture }; uGrow: { value: number } };

/**
 * Ground material. The mesh carries aFrom and aTo (how alive each spot was and
 * will be); uGrow slides between them.
 */
export function groundMaterial(u: GroundUniforms) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aFrom; attribute float aTo; uniform float uGrow;
        varying float vLife; varying float vWake; varying vec3 vP; varying vec3 vN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLife = mix(aFrom, aTo, uGrow); vWake = max(0.0, aTo - aFrom) * sin(uGrow * 3.14159); vP = position; vN = normal;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uD; varying float vLife; varying float vWake; varying vec3 vP; varying vec3 vN;
        vec4 tri(float s, vec3 w, out vec3 g) {
          vec4 a = texture2D(uD, vP.zy * s), b = texture2D(uD, vP.xz * s + 0.37), c = texture2D(uD, vP.xy * s + 0.71);
          g = vec3(0.0, a.g - 0.5, a.r - 0.5) * w.x + vec3(b.r - 0.5, 0.0, b.g - 0.5) * w.y + vec3(c.r - 0.5, c.g - 0.5, 0.0) * w.z;
          return a * w.x + b * w.y + c * w.z;
        }`)
      .replace('#include <map_fragment>', `
        vec3 n0 = normalize(vN), w = pow(abs(n0), vec3(4.0)); w /= w.x + w.y + w.z;
        vec3 g1, g2, g3;
        vec4 q1 = tri(0.8, w, g1), q2 = tri(3.1, w, g2), q3 = tri(11.0, w, g3);
        float h = vP.y / ${f(HS)}, big = q1.b, mid = q2.b, fine = q3.b;
        // rough where it is steep, softer in the meadows
        float steep0 = 1.0 - max(0.0, n0.y);
        float rug = mix(0.55, 1.5, smoothstep(0.36, 0.62, h)) * mix(1.0, 0.5, smoothstep(0.78, 0.95, h));
        vec3 groundN = normalize(n0 - (g1 * 0.7 + g2 * 0.75 + g3 * 0.4) * rug);
        float steep = 1.0 - max(0.0, groundN.y);
        float edge = (big - 0.5) * 0.05 + (mid - 0.5) * 0.03;
        float toVine = smoothstep(${f(GATES[0] - 0.012)}, ${f(GATES[0] + 0.012)}, h + edge);
        float toRidge = smoothstep(${f(GATES[1] - 0.02)}, ${f(GATES[1] + 0.03)}, h + edge * 1.6);
        // growth creeps in from the hollows, not as one flat fade
        float L = smoothstep(mid * 0.55, mid * 0.55 + 0.4, vLife);
        vec3 meadow = mix(mix(${rgb('#4d4834')}, ${rgb('#343226')}, fine), mix(${rgb('#2a4420')}, ${rgb('#587434')}, fine * 0.6 + big * 0.5 - 0.1), L);
        float row = smoothstep(-0.2, 0.7, sin(h * 300.0 + mid * 2.0));
        vec3 terrace = mix(mix(${rgb('#4a3c2d')}, ${rgb('#30281f')}, fine), mix(${rgb('#483726')}, ${rgb('#3f5826')}, row * 0.8 + fine * 0.2), L);
        vec3 scree = mix(${rgb('#4c4a47')}, ${rgb('#6e6b66')}, fine);
        vec3 alpine = mix(scree, mix(${rgb('#33491f')}, ${rgb('#59713a')}, fine), L * (1.0 - smoothstep(0.52, 0.68, h + edge)));
        vec3 soil = mix(mix(meadow, terrace, toVine), alpine, toRidge);
        float strata = 0.5 + 0.5 * sin(h * 120.0 + big * 9.0 + vP.x * 3.0);
        vec3 rock = mix(${rgb('#2f3134')}, ${rgb('#7d7a75')}, mid * 0.55 + fine * 0.25 + strata * 0.2);
        float bare = smoothstep(mix(0.68, 0.46, toRidge), mix(0.86, 0.66, toRidge), steep + (big - 0.5) * 0.3);
        vec3 ground = mix(soil, rock, bare);
        // snow settles on ledges first, then covers the summit
        float snow = smoothstep(0.0, 0.16, (h - 0.665) * 2.6 + (0.5 - steep) * 0.85 + (mid - 0.5) * 0.5 + (big - 0.5) * 0.3) * smoothstep(0.5, 0.62, h);
        ground = mix(ground, mix(${rgb('#a9bdd0')}, ${rgb('#f2f7fb')}, fine * 0.5 + 0.5), snow);
        // the shore: dark wet stones up to pale sand
        float shore = 1.0 - smoothstep(-0.05, 0.004, vP.y + (mid - 0.5) * 0.03);
        ground = mix(ground, mix(${rgb('#3a3833')}, ${rgb('#a0937a')}, fine * 0.7 + smoothstep(-0.075, -0.03, vP.y) * 0.4), shore);
        // hollows sit in shade
        ground *= mix(0.42, 1.18, smoothstep(0.12, 0.8, mid * 0.55 + big * 0.45));
        diffuseColor.rgb = ground;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.96, 0.8, bare), 0.55, snow);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(groundN, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', `
        // Contour lines: a faint map of ground still waiting, and a bright wave as it wakes.
        float k = h * 74.0, line = 1.0 - smoothstep(0.0, 1.6, abs(fract(k - 0.5) - 0.5) / max(fwidth(k), 0.0001));
        float asleep = (1.0 - smoothstep(0.08, 0.3, vLife)) * step(0.0, vP.y);
        totalEmissiveRadiance += ${rgb('#9dff4a')} * (line * asleep * 0.10 + vWake * (line * 1.4 + 0.10));`);
  };
  return m;
}
