// The stone of the great arc. Doors, slits and steps are the size of a person, so everything else feels enormous.
import * as THREE from "three";
import type { V3 } from "@/engine/contract";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import { RADIUS } from "@/engine/track";
import { ARC, FLOOR, HUB, LANDING, OUT, X, angle, onArc } from "./plan.mjs";

const DEG = Math.PI / 180, { inner, thick, depth, from, to, foot } = ARC, outer = inner + thick, front = depth / 2;
/** Height of the arc's underside above the floor, x units right of its middle. */
const under = (x: number) => HUB - FLOOR - Math.sqrt(outer * outer - x * x);

/** What a lit doorway throws on the ground: a flat wedge with hard edges. z is the foot of the wall. */
function light(m: Mason, x: number, y: number, z: number, w: number, far = 2.6) {
  const a = w * 0.5, b = w * 1.15, v = (px: number, pz: number) => [x + px, y + 0.02, z + pz];
  m.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([...v(-a, 0), ...v(-b, far), ...v(a, 0), ...v(a, 0), ...v(-b, far), ...v(b, far)], 3)), "spill");
}
/** An arched door with its doorstep, and its light on the ground. */
function door(m: Mason, x: number, y: number, z: number, paint: Paint, size: [number, number] = [1, 2.1], spill = true) {
  m.box({ at: [x, y, z + 0.35], size: [size[0] * 1.9, 0.28, 0.7], paint }).door({ at: [x, y, z], size });
  if (spill) light(m, x, y, z + 0.7, size[0]);
}
function slit(m: Mason, x: number, y: number, z: number, paint: Paint, size: [number, number] = [0.34, 1.3]) {
  m.add(new THREE.PlaneGeometry(...size).translate(x, y + size[1] / 2, z + 0.02), paint);
}
/** A line across the front of the arc, from its outer edge inwards. */
function tick(m: Mason, degrees: number, long: number, wide: number, paint: Paint = "line") {
  const a = (degrees - 90) * DEG, at = outer - 0.36 - long / 2;
  m.add(new THREE.PlaneGeometry(long, wide).rotateZ(a).translate(X + Math.cos(a) * at, HUB + Math.sin(a) * at, front + 0.03), paint);
}

/** The ring itself, with a mark for every two in a hundred. plain is only its front, for the shadow. */
export function ring(m: Mason, plain = false) {
  m.arc({ at: [X, HUB, plain ? front - 0.02 : 0], inner, outer, from: 270 + from, to: 270 + to, depth: plain ? 0.04 : depth, paint: "sandstone", segments: 120 });
  if (plain) return;
  for (let i = 1; i < 50; i++) tick(m, angle(i / 50), i % 5 ? 0.75 : 1.75, i % 5 ? 0.16 : 0.26);
}

/** The lip at the front of the arc where the marble rolls off. */
export const spout = (m: Mason) => m.arc({ at: [X, HUB, front + 1.05], inner, outer: inner + 0.9, from: 263, to: 278.5, depth: 2.1, paint: "sandstone" });

/** The gate at the target: it stands across the arc, and only a marble that got that far could pass it. */
export function gate(m: Mason, score: number) {
  const s = new THREE.Shape(), w = depth / 2, h = 4.1, r = 1.3;
  s.moveTo(-w, -0.4).lineTo(-r, -0.4).lineTo(-r, 1.9).absarc(0, 1.9, r, Math.PI, 0, true).lineTo(r, -0.4).lineTo(w, -0.4).lineTo(w, h).lineTo(-w, h);
  const a = angle(score) * DEG, place = new THREE.Matrix4().makeRotationZ(a).setPosition(...onArc(angle(score)));
  m.add(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -0.45).rotateY(Math.PI / 2), "bone", place);
}

/** The peg the marble pushes ahead of it, drawn at the lowest point of the arc, with a needle down the front of the scale. It stays at the best score. */
export const peg = (m: Mason) => m.box({ at: [0, 0, -1.7], size: [0.55, 1.6, 2.4], paint: "marigold" }).box({ at: [0, -thick, front + 0.08], size: [0.3, thick - 1.1, 0.12], paint: "marigold" });
/** Where the bigger model stood: a stone on the back wall of the arc, out of the way of the marble and its peg. */
export function stone(m: Mason, score: number) {
  m.add(new THREE.BoxGeometry(0.9, 3.4, 1).translate(0, 0.7, -front - 0.52), "mint", new THREE.Matrix4().makeRotationZ(angle(score) * DEG).setPosition(...onArc(angle(score))));
}
/** The body of a heap, under its grains. */
export const heap = (m: Mason, r: number, steep: number) => m.drum({ at: [0, 0, 0], radius: r, top: 0.01, height: r * steep, paint: "ink", sides: 72 });

/** What holds it up: a stepped base with a row of doors, and an arcade under the long climb. */
export function under_(m: Mason, plain = false) {
  if (!plain) {
    m.box({ at: [X, FLOOR, 0], size: [19, foot / 2, depth + 4.4], paint: "brick" }).box({ at: [X - 0.5, FLOOR + foot / 2, 0], size: [14, foot / 2 + 0.5, depth + 1.6], paint: "brick" });
    for (let i = 0; i < 5; i++) m.door({ at: [X - 5.9 + i * 2.7, FLOOR + foot / 2, front + 0.8], size: [0.62, 1.15] });
  }
  const s = new THREE.Shape(), a = 6.4, b = 28.4, n = 48, deep = 4.2, face = deep / 2;
  s.moveTo(a, 0).lineTo(b, 0);
  for (let i = n; i >= 0; i--) { const x = a + ((b - a) * i) / n; s.lineTo(x, under(x) + 0.15); }
  const arches: [number, number][] = [[10.6, 3.6], [16.4, 4], [22.4, 4]];
  for (const [l, w] of arches) {
    const top = under(l) - 1.5 - w / 2, h = new THREE.Path();
    h.moveTo(l, 0.02).lineTo(l + w, 0.02).lineTo(l + w, top).absarc(l + w / 2, top, w / 2, 0, Math.PI, false).lineTo(l, 0.02);
    s.holes.push(h);
  }
  m.slab({ at: [X, FLOOR, plain ? face : 0], shape: s, depth: plain ? 0.04 : deep, middle: !plain, paint: "cobalt" });
  if (plain) return;
  door(m, X + 8.4, FLOOR, face, "cobalt");
  slit(m, X + 15.3, FLOOR + 3.4, face, "cobaltDeep");
  for (const [x, y, lit] of [[21.4, 2.6, 1], [21.4, 6.2, 0], [27.4, 4, 0], [27.4, 8, 1], [27.4, 12, 0], [27.4, 16, 1], [24.4, 14, 0]] as const) slit(m, X + x, FLOOR + y, face, lit ? "door" : "cobaltDeep");
}

/** The house the marble lands on. */
export function house(m: Mason, plain = false) {
  const { left, right, top } = LANDING, w = right - left, mid = (left + right) / 2, h = top - FLOOR, front = LANDING.depth / 2;
  m.box({ at: [mid, FLOOR, plain ? front - 0.02 : 0], size: [w, h, plain ? 0.04 : LANDING.depth], paint: "bone" });
  if (plain) return;
  m.box({ at: [mid, top - 0.7, 0], size: [w + 0.5, 0.7, LANDING.depth + 0.5], paint: "bone" });
  for (let i = 0; i < 4; i++) m.box({ at: [mid, FLOOR + i * 0.38, front + 1.3 - i * 0.32], size: [2.4, 0.38, 2.6 - i * 0.64], paint: "bone" });
  m.door({ at: [mid, FLOOR + 1.52, front], size: [1.05, 2.2] });
  light(m, mid, FLOOR, front + 2.6, 1.5);
  slit(m, left + 1.2, FLOOR + 6, front, "door");
  slit(m, right - 1.2, FLOOR + 6, front, "boneDeep");
  slit(m, mid, FLOOR + 7.6, front, "boneDeep");
}

/** The low wall with the channel that leads away. */
export function wayOut(m: Mason) {
  const { from: a, to: b, z, y } = OUT, points: V3[] = [[a - 1, y + 0.3, z], [a + 8, y, z], [b, y - 0.3, z]];
  m.channel({ points, radius: RADIUS, paint: "sandstone" });
  m.box({ at: [(a + b) / 2 - 0.5, FLOOR, z], size: [b - a + 1, y - FLOOR - RADIUS - 0.4, 2.4], paint: "sandstone" });
  m.box({ at: [(a + b) / 2 - 0.5, FLOOR, z], size: [b - a + 2.4, 0.5, 3.8], paint: "brick" });
  for (let i = 0; i < 7; i++) m.door({ at: [a + 3.2 + i * 4.6, FLOOR + 0.5, z + 1.2], size: [0.6, 1.1] });
}
