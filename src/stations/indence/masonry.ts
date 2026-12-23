// The well itself: nine walls standing one in front of the other, and the white ribbon of giant steps
// that folds down them from the rim to the water. Small steps in the corners are for people.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import type { Plan } from "./plan.mjs";

type P = [number, number];

/** The quiet wall behind instrument k. */
const WALLS: Paint[] = ["cobalt", "plum", "cobalt", "ink", "plum", "cobalt", "ink", "plum", "cobalt", "ink"];
export const wall = (k: number) => WALLS[k];
export const DARK: Partial<Record<Paint, Paint>> = { cobalt: "cobaltDeep", bone: "boneDeep", plum: "plumDeep", mint: "mintDeep", brick: "brickDeep", ink: "cobaltDeep" };

/** The top line of flight j: landing j, the giant steps, then landing j + 1. From its high end to its low end. */
export function profile(p: Plan, j: number): P[] {
  const a = p.zone(j), b = p.zone(j + 1), right = p.isRight(j), from = p.tip(j), to = p.tip(j + 1), hi = p.floor(j), lo = p.floor(j + 1);
  const n = p.steps, w = (to - from) / (n - 1), h = (hi - lo) / n, out: P[] = [[right ? a[1] : a[0], hi], [from, hi]];
  for (let i = 1; i <= n; i++) { out.push([from + w * (i - 1), hi - h * i]); if (i < n) out.push([from + w * i, hi - h * i]); }
  out.push([right ? b[0] : b[1], lo]);
  return out;
}

/** A narrow lit window or a dark one, painted on a wall that faces us. */
export function slit(m: Mason, x: number, y: number, z: number, lit: boolean, paint: Paint, size: P = [0.36, 1.3]) {
  m.add(new THREE.PlaneGeometry(...size).translate(x, y + size[1] / 2, z + 0.02), lit ? "door" : DARK[paint] ?? "ink");
}
/** A doorway with its doorstep. */
export function doorway(m: Mason, x: number, y: number, z: number, paint: Paint, size: P = [1, 2.1]) {
  m.door({ at: [x, y, z], size }).box({ at: [x, y, z + 0.32], size: [size[0] * 1.9, 0.24, 0.64], paint });
}

/** Steps against a wall at x: as high as high there, down to nothing at x + run. z is their front. */
export function stairs(m: Mason, x: number, y: number, z: number, run: number, high: number, deep: number, steps: number, paint: Paint) {
  const s: P[] = [[x, y]];
  for (let i = 0; i < steps; i++) { const a = high * (1 - i / steps); s.push([x + (run * i) / steps, y + a], [x + (run * (i + 1)) / steps, y + a]); }
  s.push([x + run, y]);
  m.slab({ at: [0, 0, z], depth: deep, paint, shape: run > 0 ? s.reverse() : s });
}

const THICK = 1.15;
/** All the walls and the ribbon, in one shape. */
export function well(m: Mason, p: Plan, tall: boolean) {
  const bottom = p.plain - 2, d = p.deep;
  // Behind the first landing, up to the rim.
  m.box({ at: [(p.left[1] + p.right[1]) / 2, bottom, p.face(-1) - d / 2], size: [p.right[1] - p.left[1], p.rim - bottom, d], paint: wall(1) });
  for (let j = 0; j < 8; j++) {
    const top = profile(p, j), dir = p.isRight(j) ? -1 : 1, x0 = top[0][0], x1 = top[top.length - 1][0], n = top.length, front = p.face(j) + 0.3;
    /** The ribbon is a folded plate: its underside is its top, moved in and down. */
    const lower = (by: number) => top.map(([x, y], i): P => [i === 0 || i === n - 1 ? x : x - dir * by, y - by]);
    m.slab({ at: [0, 0, p.face(j)], depth: d, paint: wall(j + 2), shape: [[x0, bottom], ...lower(THICK * 0.6), [x1, bottom]] });
    m.slab({ at: [0, 0, front], depth: d + 0.3, paint: "bone", shape: [...top, ...lower(THICK).reverse()] });

    // Steps for people, in the corner of every giant one.
    const from = p.tip(j), w = (p.tip(j + 1) - from) / (p.steps - 1), h = (p.floor(j) - p.floor(j + 1)) / p.steps, run = Math.min(2.6, Math.abs(w) * 0.55), k = 5;
    for (let i = 1; i <= p.steps; i++) stairs(m, from + w * (i - 1), p.floor(j) - h * i, front, dir * run, (h * k) / (k + 1), 1.7, k, "bone");
  }
  // Somebody lives behind these walls: doors that open onto the steps, and windows under the landings.
  for (let j = 0; j < 8; j++) {
    const from = p.tip(j + 1), w = (p.tip(j + 2) - from) / (p.steps - 1), h = p.drop / p.steps, z = p.face(j), paint = wall(j + 2);
    if (j < 7) doorway(m, from + w * 1.42, p.floor(j + 1) - h * 2, z, "bone");
    if (j > 0 && j < 6 && !tall) for (let i = 0; i < 7; i++) slit(m, p.tip(j) + p.dir(j) * (5 + i * 2.5), p.floor(j) - 5.2, z, (i * 3 + j) % 5 === 1, paint);
  }
}

/** The rock the well is cut into, right of it. Seen where the drawing's section goes through. */
export function rock(m: Mason, p: Plan) {
  const x0 = p.right[1], x1 = x0 + 26;
  m.box({ at: [(x0 + x1) / 2, p.plain - 1, -7], size: [x1 - x0, p.rim - p.plain + 1, 22], paint: "floor" });
  // The rim goes on behind the well: close behind the arcade, and further back behind the first wall.
  m.box({ at: [(p.left[0] + p.left[1]) / 2, p.rim - 1, -11], size: [p.left[1] - p.left[0], 1, 14.8], paint: "floor" });
  m.box({ at: [(p.left[1] + x0) / 2, p.rim - 1.02, -14.5], size: [x0 - p.left[1], 1, 7], paint: "floor" });
}
