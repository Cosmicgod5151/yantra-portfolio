// The buildings of this station, as shapes for the mason.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import { RADIUS } from "@/engine/track";
import { YEARS } from "./courses";
import { ARM, JOURNEY, RIM, RINGS, SCALE, TIP, WAY, onScale } from "./plan";
import type { Ring } from "./rings";

const rad = Math.PI / 180, { cos, sin } = Math;
/** A flat bar on an upright face, pointing away from the middle: a cut mark. */
const cut = (m: Mason, deg: number, from: number, to: number, wide: number, z: number, paint: "line" | "cobalt" = "line") => { const a = deg * rad, r = (from + to) / 2; m.add(new THREE.PlaneGeometry(to - from, wide).rotateZ(a).translate(cos(a) * r, sin(a) * r, z), paint); };

/** The fixed rim with its marks, and the cross behind the rings that holds them. Zero is the astrolabe's middle. */
export function rim(m: Mason) {
  const { inner, outer, depth, open, gate } = RIM, z = depth / 2 + 0.03;
  m.arc({ at: [0, 0, 0], inner, outer, from: gate[1] - 360, to: open[0], depth, paint: "marigold", segments: 160 });
  m.arc({ at: [0, 0, 0], inner, outer, from: open[1], to: gate[0], depth, paint: "marigold", segments: 100 });
  for (let i = 0; i < 120; i++) {
    const d = i * 3, big = i % 10 === 0;
    if ((d > open[0] - 2 && d < open[1] + 2) || (d > gate[0] - 1.5 && d < gate[1] + 1.5)) continue;
    cut(m, d, outer - (big ? 1.25 : i % 5 ? 0.62 : 0.9), outer - 0.18, big ? 0.24 : 0.12, z);
  }
  for (const t of [55, 145]) m.add(new THREE.BoxGeometry(outer * 2 - 1, 1.1, 0.7).rotateZ(t * rad).translate(0, 0, -depth / 2 - 0.1), "sandstone");
  m.add(new THREE.CylinderGeometry(2.5, 2.5, 2.2, 64).rotateX(Math.PI / 2), "sandstone");
}
/** The stone in the bottom of the rim that goes down with the marble. */
export function gate(m: Mason) {
  m.arc({ at: [0, 0, 0], inner: RIM.inner, outer: RIM.outer, from: RIM.gate[0] + 0.4, to: RIM.gate[1] - 0.4, depth: RIM.depth, paint: "sandstone", segments: 12 });
}

/** One ring: a mark for every skill. A filled one was used in a project here, an open one wasn't. Only the ring in hand is in full colour. */
export function ring(m: Mason, which: number, { skills }: Ring, inHand: boolean) {
  const { inner, outer } = RINGS[which], mid = (inner + outer) / 2, n = skills.length, z = 0.83, size = inHand ? 0.46 : 0.3;
  m.arc({ at: [0, 0, 0], inner, outer, from: 0, to: 360, depth: 1.6, paint: inHand ? "marigold" : "sandstone", segments: 160 });
  skills.forEach((s, i) => {
    const d = 90 - (i * 360) / n, a = d * rad, x = cos(a) * mid, y = sin(a) * mid;
    m.add((s.used.length ? new THREE.CircleGeometry(size, 32) : new THREE.RingGeometry(size - (inHand ? 0.16 : 0.11), size, 32)).translate(x, y, z), s.used.length && inHand ? "cobalt" : "line");
    cut(m, d - 180 / n, inner + 0.25, outer - 0.25, 0.13, z);
  });
}

/** The pointer: two rails over all three rings, so every mark can be seen between them, and a spire above the rim. */
export function pointer(m: Mason) {
  const z = 2.35, from = -1.2, to = RIM.outer + 0.5, tip = TIP - RIM.y;
  for (const s of [-1, 1]) m.box({ at: [s * 1.02, from, z], size: [0.4, to - from, 0.5], paint: "cobalt" });
  m.slab({ at: [0, 0, z + 0.25], depth: 0.5, paint: "cobalt", shape: [[-1.22, to - 0.6], [1.22, to - 0.6], [1.22, to + 0.2], [1.75, to + 0.9], [0, tip], [-1.75, to + 0.9], [-1.22, to + 0.2]] });
  m.add(new THREE.CylinderGeometry(1.75, 1.75, 1.1, 48).rotateX(Math.PI / 2).translate(0, 0, z - 0.1), "cobalt");
  m.add(new THREE.CircleGeometry(0.7, 32).translate(0, 0, z + 0.47), "marigold");
}
/** What the pointer throws: a narrow needle, so its shadow is a line that can be read and hides nothing. */
export const needle = (m: Mason) => m.slab({ at: [0, 0, 2.6], depth: 0.5, paint: "cobalt", shape: [[-0.2, 0], [0.2, 0], [0.2, TIP - RIM.y - 1], [0, TIP - RIM.y], [-0.2, TIP - RIM.y - 1]] });
/** A stone with a year on it. It faces us; the words are laid on it by the page. */
export const sign = (m: Mason, [w, h]: readonly [number, number]) => m.box({ at: [0, 0, 0], size: [w, h, 0.5], paint: "plum" });
/** A star pointer, as on an old astrolabe. Folded away it lies behind the rim, and it swings out to point at a project. Zero is its hinge. */
export function arm(m: Mason) {
  const s = new THREE.Shape(), l = ARM.long;
  s.moveTo(-0.5, -0.4).quadraticCurveTo(-1, l * 0.42, 0, l).quadraticCurveTo(0.62, l * 0.4, 0.5, -0.4).lineTo(-0.5, -0.4);
  m.slab({ at: [0, 0, 0.2], shape: s, depth: 0.4, paint: "cobalt" });
}

/** What the astrolabe stands in: two stepped houses with an open way between them for the gate. */
export function cradle(m: Mason) {
  const r = RIM.outer + 0.06, y0 = RIM.y, way = 2.2;
  for (const s of [-1, 1]) {
    const wall = (to: number, z: number, deep: number, up: number) => {
      const p: [number, number][] = [[s * way, 0], [s * to, 0]], n = 24, top = (x: number) => Math.min(up, y0 - Math.sqrt(Math.max(0, r * r - x * x)));
      for (let i = 0; i <= n; i++) { const x = to + ((way - to) * i) / n; p.push([s * x, top(x)]); }
      if (s < 0) p.reverse();
      m.slab({ at: [0, 0, z], shape: p, depth: deep, paint: "mint" });
    };
    wall(11.4, 2.6, 5.2, 9.6);
    m.box({ at: [s * (way + 6.3), 0, 0.6], size: [12.6, 2.3, 8.4], paint: "mint" });
    m.box({ at: [s * (way + 7), 0, 0.8], size: [14, 0.9, 10.4], paint: "plum" });
    for (let i = 0; i < 4; i++) m.door({ at: [s * (way + 2 + i * 3), 0.9, 4.8], size: [0.7, 1.15] });
    for (let i = 0; i < 2; i++) m.door({ at: [s * (7.6 + i * 2.3), 2.3, 2.6], size: [0.75, 1.7 + i * 1.5] });
  }
}

/** The bank of the year scale, its gutter, and a line where a new year begins. */
export function scale(m: Mason) {
  const { inner, outer, high, low, half } = SCALE, n = 96;
  const ring = (r: number, y: number) => Array.from({ length: n + 1 }, (_, i) => onScale(((i / n) * 2 - 1) * half * rad, r, y));
  const strip = (a: [number, number, number][], b: [number, number, number][]) => {
    const v: number[] = [];
    for (let i = 0; i < n; i++) v.push(...a[i], ...b[i], ...b[i + 1], ...a[i], ...b[i + 1], ...a[i + 1]);
    m.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3)), "bone");
  };
  strip(ring(inner, high), ring(outer, low));
  strip(ring(inner - 0.02, 0), ring(inner, high));
  for (const e of [0, n]) {
    const [a, b, c, d] = [ring(inner, high)[e], ring(outer, low)[e], ring(outer, 0)[e], ring(inner, 0)[e]], v = e ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    m.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v.flat(), 3)), "bone");
  }
  // Fine marks along the upper edge, as on every scale here, and one long line for a new year.
  const mark = (a: number, r0: number, r1: number, wide: number) => {
    const y = (r: number) => high + ((low - high) * (r - inner)) / (outer - inner) + 0.04, w = wide / 2, v = [onScale(a - w / r0, r0, y(r0)), onScale(a - w / r1, r1, y(r1)), onScale(a + w / r1, r1, y(r1)), onScale(a + w / r0, r0, y(r0))];
    m.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([v[0], v[1], v[2], v[0], v[2], v[3]].flat(), 3)), "line");
  };
  for (let i = 0; i <= 72; i++) mark((-half + 1 + (i / 72) * (2 * half - 2)) * rad, inner + 0.2, inner + (i % 6 ? 0.8 : 1.25), i % 6 ? 0.12 : 0.22);
  for (const y of YEARS) if (y.from !== null) mark(y.from, inner + 0.2, outer - 0.1, 0.34);
}
/** The gutter that takes the marble from the gate, round the foot of the scale and away. */
export function gutter(m: Mason) {
  const h = SCALE.half * rad, round = Array.from({ length: 49 }, (_, i) => onScale(-h + (i / 48) * 2 * h, SCALE.gutter, JOURNEY.away[0][1]));
  lane(m, [...JOURNEY.lane.slice(1, -1), ...round, ...JOURNEY.away.slice(1)]);
}
/** A low stone lane with a groove along its top: the marble sinks in a little and is seen almost whole. */
function lane(m: Mason, points: [number, number, number][]) {
  const r = RADIUS + 0.04, top = -0.5, g = Math.sqrt(r * r - top * top), w = 1.3, foot = -points[0][1] + 0.02, up = new THREE.Vector3(0, 1, 0);
  const profile: [number, number][] = [[-w, foot], [w, foot], [w, top], [g, top]];
  for (let i = 1; i < 8; i++) { const a = Math.asin(top / r), t = a - ((Math.PI + 2 * a) * i) / 8; profile.push([cos(t) * r, sin(t) * r]); }
  profile.push([-g, top], [-w, top]);
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal"), n = 220, v: number[] = [];
  const at = Array.from({ length: n + 1 }, (_, i) => line.getPointAt(i / n)), rings = at.map((p, i) => {
    const side = new THREE.Vector3().subVectors(at[Math.min(n, i + 1)], at[Math.max(0, i - 1)]).cross(up).normalize();
    return profile.map(([x, y]) => new THREE.Vector3(p.x + side.x * x, p.y + y, p.z + side.z * x));
  });
  const k = profile.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) for (const q of [rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % k], rings[i][j], rings[i + 1][(j + 1) % k], rings[i][(j + 1) % k]]) v.push(q.x, q.y, q.z);
  m.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3)), "sandstone");
  const end = rings[0].map((q) => q.clone());
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(profile.map(([x, y]) => new THREE.Vector2(x, y)), [])) m.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([end[a], end[b], end[c]].flatMap((q) => [q.x, q.y, q.z]), 3)), "sandstone");
}
/** The way in. */
export const wayIn = (m: Mason) => m.aqueduct({ points: WAY, radius: RADIUS, ground: 0, paint: "sandstone", span: 9, thick: 2.4 });

