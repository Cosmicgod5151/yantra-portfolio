// Everything at the broken dial that is made of stone, brass or skin. One function for each thing.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import { RADIUS } from "@/engine/track";
import { BASE, BELL, BLOCK, DIAL, DRUM, NEEDLE, OUT, PILLOW, WAY } from "./plan";

type P = [number, number];
const rad = Math.PI / 180;
const plane = (m: Mason, paint: Paint, w: number, h: number, x: number, y: number, z: number, turn = 0) => m.add(new THREE.PlaneGeometry(w, h).rotateZ(turn).translate(x, y, z), paint);

/** A lit doorway with its doorstep, and the light it throws on the ground. */
function doorway(m: Mason, x: number, y: number, z: number, paint: Paint) {
  m.door({ at: [x, y, z], size: [1, 2.1] }).box({ at: [x, y, z + 0.35], size: [1.9, 0.24, 0.7], paint });
  const a = 0.5, b = 1.2, near = z + 0.7, far = near + 2.4, v = (px: number, pz: number) => [x + px, y + 0.02, pz];
  m.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([...v(-a, near), ...v(-b, far), ...v(a, near), ...v(a, near), ...v(-b, far), ...v(b, far)], 3)), "spill");
}

/** What it all stands on: one long block with doors at its foot, and a stair up to the drum. */
export function base(m: Mason, paint: Paint) {
  const { h, left, right, back, front } = BASE, w = right - left, x = (left + right) / 2;
  m.box({ at: [x, 0, (back + front) / 2], size: [w, h, front - back], paint });
  for (const at of [-15.6, -12.4, -7.4, -4.4, 4.4, 7.4, 11.2, 14.2]) doorway(m, at, 0, front, paint);
  for (const b of [BLOCK.awake, BLOCK.drowsy]) m.box({ at: [b.x, h, BLOCK.z], size: [b.w, BLOCK.h, BLOCK.d], paint });
  const n = 9, tread = 0.42;
  for (let i = 0; i < n; i++) m.box({ at: [0, 0, front - 0.6 + tread * (n - i) - tread / 2], size: [2.8, (h * (i + 1)) / n, tread], paint });
}

/** The wall of windows and the measuring arch round it, with 24 marks. */
export function dial(m: Mason) {
  const { y, inner, outer, depth, front } = DIAL, stone = depth + 0.7;
  const wall = new THREE.Shape().moveTo(-inner, BASE.h).lineTo(inner, BASE.h).lineTo(inner, y).absarc(0, y, inner, 0, Math.PI, false).lineTo(-inner, BASE.h);
  m.slab({ at: [0, 0, front], depth, curve: 96, paint: "cobalt", shape: wall });
  m.arc({ at: [0, y, 0], inner, outer, from: 0, to: 180, depth: stone, paint: "sandstone", segments: 128 });
  for (const side of [-1, 1]) m.box({ at: [(side * (inner + outer)) / 2, BASE.h, 0], size: [outer - inner, y - BASE.h, stone], paint: "sandstone" });
  for (let i = 0; i <= 24; i++) {
    const a = (Math.PI * i) / 24, long = i % 6 ? 0.85 : 1.85, at = outer - 0.42 - long / 2;
    plane(m, "line", long, i % 6 ? 0.17 : 0.27, Math.cos(a) * at, y + Math.sin(a) * at, stone / 2 + 0.03, a);
  }
}

/** A stair for people, over the arch from foot to foot, and a small domed lookout at the top. */
export function stair(m: Mason) {
  const { y, outer } = DIAL, high = 0.36, from = 7, n = 74, wide = 1.5;
  const at = (i: number): P => { const a = (180 - from - ((180 - 2 * from) * i) / n) * rad; return [Math.cos(a) * (outer + high), y + Math.sin(a) * (outer + high)]; };
  const top: P[] = [at(0)];
  for (let i = 0; i < n; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1); top.push(by > ay ? [ax, by] : [bx, ay], [bx, by]); }
  const under = Array.from({ length: n + 1 }, (_, i): P => { const [x, h] = at(n - i), k = (outer - 0.1) / (outer + high); return [x * k, y + (h - y) * k]; });
  m.slab({ at: [0, 0, 0], shape: [...top, ...under], depth: wide, middle: true, paint: "bone" });
  const crown = y + outer + high;
  m.box({ at: [0, crown - 0.3, 0], size: [3.2, 0.55, 3.2], paint: "bone" });
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.box({ at: [x, crown + 0.25, z], size: [0.34, 1.9, 0.34], paint: "bone" });
  m.box({ at: [0, crown + 2.15, 0], size: [3, 0.28, 3], paint: "bone" }).dome({ at: [0, crown + 2.43, 0], radius: 1.18, paint: "bone" });
  m.box({ at: [0, crown + 3.5, 0], size: [0.16, 0.7, 0.16], paint: "bone" });
}

/** A watch hand with a hollow moon near its tip. When it lies down, that is its head. */
export function needle(m: Mason) {
  const { long } = NEEDLE, head = 10.7, r = 1.2, thick = 0.72;
  const s = new THREE.Shape(), neck = Math.asin(0.3 / r), tail = -1.7;
  s.moveTo(tail, -0.52).lineTo(0, -0.88).lineTo(head - Math.cos(neck) * r, -0.3).absarc(head, 0, r, Math.PI + neck, -0.26, false);
  s.lineTo(long, -0.05).lineTo(long, 0.05).absarc(head, 0, r, 0.26, Math.PI - neck, false).lineTo(0, 0.88).lineTo(tail, 0.52).absarc(tail, 0, 0.52, Math.PI / 2, Math.PI * 1.5, false);
  s.holes.push(new THREE.Path().absarc(head + 0.24, 0, 0.74, 0, Math.PI * 2, true));
  m.slab({ at: [0, 0, 0], shape: s, depth: thick, curve: 40, middle: true, paint: "bone" });
  // The pivot it turns on: a round plate with a brass pin through it.
  m.add(new THREE.CylinderGeometry(1.5, 1.5, thick + 0.3, 48).rotateX(Math.PI / 2), "bone");
  m.add(new THREE.CylinderGeometry(0.92, 0.92, thick + 0.36, 40).rotateX(Math.PI / 2), "ink");
  m.add(new THREE.CylinderGeometry(0.62, 0.62, thick + 1.1, 36).rotateX(Math.PI / 2), "marigold");
}

/** The drum the marble beats: a skin with a dark patch in the middle, like a tabla. */
export function drum(m: Mason) {
  const { r, h } = DRUM, line = [[r * 0.86, 0], [r * 1.02, h * 0.3], [r * 1.02, h * 0.62], [r * 0.95, h * 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  m.add(new THREE.LatheGeometry(line, 56), "mint");
  m.drum({ at: [0, h * 0.82, 0], radius: r * 1.07, height: h * 0.18, paint: "bone" });
  m.add(new THREE.CircleGeometry(r * 0.62, 40).rotateX(-Math.PI / 2).translate(0, h + 0.012, 0), "ink");
}

/** An alarm bell in its own little arch, on the side that says awake. Nothing here ever rings it. */
export function bell(m: Mason) {
  const w = 4, gap = 2.9, h = 5.9, spring = 3.1, s = new THREE.Shape(), [x, y, z] = BELL;
  s.moveTo(-w / 2, 0).lineTo(-w / 2, h - 1.1).lineTo(-0.7, h).lineTo(0.7, h).lineTo(w / 2, h - 1.1).lineTo(w / 2, 0).lineTo(gap / 2, 0).lineTo(gap / 2, spring).absarc(0, spring, gap / 2, 0, Math.PI, false).lineTo(-gap / 2, 0);
  m.slab({ at: [x, y, z], shape: s, depth: 1.5, middle: true, paint: "bone" });
  const brass = [[0.02, 1.86], [0.34, 1.82], [0.56, 1.6], [0.64, 1.1], [0.78, 0.55], [1.02, 0.16], [1.18, 0], [1.02, -0.02], [0.02, 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), foot = y + 2.05;
  m.add(new THREE.LatheGeometry(brass.reverse(), 48).translate(x, foot, z), "marigold");
  m.box({ at: [x, foot + 1.8, z], size: [0.28, spring + gap / 2 - 2.05 - 1.6, 0.28], paint: "ink" });
  m.add(new THREE.SphereGeometry(0.26, 16, 12).translate(x, foot - 0.12, z), "ink");
}

/** A plump pillow, dented where the needle lies. Corners stick out a little, as they do. */
export function pillow(m: Mason) {
  const { at: [x, y, z], w, d, h } = PILLOW, n = 40, k = 24, v: number[] = [], index: number[] = [];
  const point = (p: number, q: number, up: boolean) => {
    const px = (w / 2) * p * (1 - 0.055 * (1 - q * q)), pz = (d / 2) * q * (1 - 0.075 * (1 - p * p)), full = ((1 - p ** 6) * (1 - q ** 6)) ** 0.5 * (1 - 0.16 * (p * p + q * q));
    const dent = Math.exp(-(((px + 1.1) / 1.7) ** 2) - ((pz + 0.85) / 1.3) ** 2) * 0.62;
    return [x + px, y + h * 0.42 + (up ? full * (h * 0.58 - dent) : -full * h * 0.42), z + pz];
  };
  for (const up of [true, false]) {
    const first = v.length / 3;
    for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) v.push(...point(Math.sin(((i / n) * 2 - 1) * (Math.PI / 2)), Math.sin(((j / k) * 2 - 1) * (Math.PI / 2)), up));
    for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; index.push(...(up ? [a, c, b, b, c, e] : [a, b, c, b, e, c])); }
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  m.add(g, "bone");
}

/** The way in: an aqueduct, and a last stone that sticks out so the marble can jump. */
export function wayIn(m: Mason) {
  const pier = WAY[WAY.length - 2], lip = WAY[WAY.length - 1];
  m.aqueduct({ points: WAY.slice(0, -1), radius: RADIUS, ground: 0, paint: "sandstone", span: 8, thick: 2.4 });
  m.channel({ points: [pier, lip], radius: RADIUS, paint: "sandstone" });
  m.slab({ at: [pier[0], pier[1] - RADIUS - 0.4, pier[2]], shape: [[-0.2, 0], [3.4, 0.2], [-0.2, -3]], depth: 1.3, middle: true, paint: "sandstone" });
}
/** The way out: a channel on a low wall, to the edge of the terrace. */
export function wayOut(m: Mason) {
  const [from, y, z] = OUT[0], to = OUT[OUT.length - 1][0], long = to - from;
  m.channel({ points: [[from - 0.9, y + 0.05, z], ...OUT], radius: RADIUS, paint: "sandstone" });
  m.box({ at: [from + long / 2 - 0.45, 0, z], size: [long + 0.9, y - RADIUS - 0.65, 2.4], paint: "sandstone" });
  m.box({ at: [from + long / 2 - 0.45, 0, z], size: [long + 2, 0.5, 3.8], paint: "brick" });
  for (let i = 0; i < 6; i++) m.door({ at: [from + 2 + i * 5.4, 0.5, z + 1.2], size: [0.6, 1.1] });
}
