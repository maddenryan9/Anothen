import * as THREE from 'three';

import { LESSONS } from '@/content';

import { NODES, clamp, mix, step01, surf } from './terrain';
import { glowTexture, type Progress } from './world';

// The checkpoints along the trail. They always face you and stay the same size
// on screen, so they are easy to tap at any zoom:
//   neon green with a check = finished · bright and pulsing = where you are · dark with a lock = not open yet
// They are hexagons like the logo and the streak marks. Milestones and stage finales have a gold edge.

type Look = 'done' | 'here' | 'locked';
const FACE: Record<Look, string> = { done: '#5cf77a', here: '#d6ff3a', locked: '#0a1714' };
const RIM: Record<Look, string> = { done: '#0b2a18', here: '#0b1f0c', locked: '#6f8f88' };
const MARK: Record<Look, string> = { done: '#04210f', here: '#0a1c04', locked: '#a9c2bc' };
const GOLD = '#ffd27a';
const PX: Record<Look, number> = { done: 16, here: 23, locked: 12.5 };

const shape = (pts: [number, number][]) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
function icons(): Record<Look, THREE.BufferGeometry[]> {
  const check = shape([[-0.5, 0.02], [-0.34, 0.18], [-0.12, -0.05], [0.36, 0.42], [0.52, 0.26], [-0.12, -0.38]]);
  const play = shape([[-0.26, -0.42], [-0.26, 0.42], [0.46, 0]]);
  const body = shape([[-0.38, -0.42], [0.38, -0.42], [0.38, 0.1], [-0.38, 0.1]]);
  const arc = new THREE.RingGeometry(0.18, 0.31, 20, 1, 0, Math.PI).translate(0, 0.1, 0);
  return { done: [check], here: [play], locked: [body, arc] };
}

export function buildMarkers(scene: THREE.Scene, start: Progress) {
  const hexagon = new THREE.CircleGeometry(1.12, 6, Math.PI / 6), glow = glowTexture();
  const ic = icons();
  const flat = (color: string, order: number) => ({ mat: new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), order });
  const all = LESSONS.map((l, i) => {
    const { h, a } = NODES[i], g = new THREE.Group(), special = l.milestone || l.finale;
    g.position.copy(surf(h, a, 0.03)).y += 0.045;
    const add = (geo: THREE.BufferGeometry, color: string, order: number, z: number, size = 1) => {
      const { mat } = flat(color, order), m = new THREE.Mesh(geo, mat);
      m.renderOrder = order;
      m.position.z = z;
      m.scale.setScalar(size);
      g.add(m);
      return m;
    };
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#b6ff3a', transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    halo.renderOrder = 20;
    halo.scale.setScalar(5);
    g.add(halo);
    const pulse = add(new THREE.RingGeometry(1.04, 1.12, 6, 1, Math.PI / 6), '#d6ff3a', 21, 0);
    const rim = add(hexagon, '#ffffff', 22, 0, special ? 1.24 : 1.16), face = add(hexagon, '#ffffff', 23, 0);
    const marks = (Object.keys(ic) as Look[]).map((k) => ({ k, parts: ic[k].map((geo) => add(geo, MARK[k], 24, 0)) }));
    scene.add(g);
    return { g, special, halo, pulse, rim, face, marks, normal: new THREE.Vector3(Math.cos(a), 0.35, Math.sin(a)).normalize(), look: 'locked' as Look, shown: 0, pop: 1 };
  });

  const set = (s: Progress, first = false) => all.forEach((m, i) => {
    const look: Look = s.done[i] ? 'done' : i === s.current ? 'here' : 'locked';
    if (look !== m.look && !first) m.pop = 0;
    m.look = look;
    m.face.material.color.set(FACE[look]);
    m.rim.material.color.set(m.special ? GOLD : RIM[look]);
    m.halo.visible = m.pulse.visible = look === 'here';
    m.marks.forEach((x) => x.parts.forEach((p) => { p.visible = x.k === look; }));
  });
  set(start, true);

  const toEye = new THREE.Vector3(), v = new THREE.Vector3();
  return {
    set,
    /** unitsPerPx: world size of one screen pixel, one unit from the eye. near: 0 far away .. 1 zoomed in. */
    tick: (t: number, dt: number, camera: THREE.PerspectiveCamera, unitsPerPx: number, near: number) => all.forEach((m) => {
      toEye.copy(camera.position).sub(m.g.position);
      const dist = toEye.length(), facing = step01(0.12, 0.34, toEye.divideScalar(dist).dot(m.normal));
      m.shown = facing;
      m.pop = Math.min(1, m.pop + dt * 1.6);
      m.g.visible = facing > 0.01;
      if (!m.g.visible) return;
      m.g.quaternion.copy(camera.quaternion);
      m.g.scale.setScalar(PX[m.look] * unitsPerPx * dist * mix(0.55, 1, near) * (1 + Math.sin(m.pop * Math.PI) * 0.7));
      const op = facing * (m.look === 'locked' ? 0.92 : 1);
      [m.rim, m.face, ...m.marks.flatMap((x) => x.parts)].forEach((p) => { p.material.opacity = op; });
      if (m.look === 'here') {
        const ph = (t * 0.6) % 1;
        m.pulse.scale.setScalar(1.2 + ph * 1.5);
        m.pulse.material.opacity = facing * (1 - ph);
        m.halo.material.opacity = facing * (0.75 + 0.2 * Math.sin(t * 3));
      }
    }),
    /** Where checkpoint i is on screen, 0..1 across and down. */
    project: (i: number, camera: THREE.Camera) => {
      v.copy(all[i].g.position).project(camera);
      return { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5, shown: v.z < 1 ? clamp(all[i].shown) : 0 };
    },
  };
}
