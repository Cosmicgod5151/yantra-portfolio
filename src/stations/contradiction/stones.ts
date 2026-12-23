// Everything at the twin towers that is made of stone or brass. One function for each thing.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import { RADIUS } from "@/engine/track";
import { BASE, CUP, CUPS, DISH, LEDGE, OUT, ROOF, TOWER, TOWER_X, VERDICTS, WAY } from "./plan";
import { PIVOTS } from "./view.mjs";

type P = [number, number, number];
type Pair = { solid: Extract<Paint, "cobalt" | "mint" | "plum" | "brick" | "bone">; lit: Paint; deep: Paint };
export const PAINT: [Pair, Pair] = [{ solid: "cobalt", lit: "cobaltIn", deep: "cobaltDeep" }, { solid: "mint", lit: "mintIn", deep: "mintDeep" }];
const rad = Math.PI / 180;

/** Four-cornered faces, each with the way it looks at every corner, so curved walls change tone in clean steps. */
class Faces {
  private at: number[] = [];
  private to: number[] = [];
  add(p: [P, P, P, P], n: [P, P, P, P]) {
    const [a, b, c] = p.map((v) => new THREE.Vector3(...v)), flat = b.clone().sub(a).cross(c.clone().sub(a));
    const order = flat.dot(new THREE.Vector3(...n[0])) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of order) { this.at.push(...p[i]); this.to.push(...n[i]); }
  }
  geometry() {
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(this.at, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(this.to, 3));
  }
}

/** Measures and faces that both twins share. a is an angle in degrees: 0 faces the front, 90 the right. */
function kit(which: 0 | 1) {
  const { r, inner, foot, wall, arches } = TOWER, x = which ? TOWER_X : -TOWER_X, top = foot + wall, step = 360 / arches.count, half = arches.half, round = half * rad * r, n = 20;
  const at = (a: number, y: number, far: number): P => [x + Math.sin(a * rad) * far, y, Math.cos(a * rad) * far];
  const out = (a: number): P => [Math.sin(a * rad), 0, Math.cos(a * rad)], along = (a: number, k: number, up: number): P => [Math.cos(a * rad) * k, up, -Math.sin(a * rad) * k];
  /** Runs along the curve of arch k: two angles and the height of the arch at each. */
  const arch = (k: number, draw: (a: number, b: number, p: number, q: number, d: number, e: number) => void) => {
    const mid = arches.first + k * step, spring = foot + arches.heights[k % arches.heights.length] - round, edge = (i: number) => -Math.cos((Math.PI * i) / n), high = (d: number) => spring + round * Math.sqrt(Math.max(0, 1 - d * d));
    for (let i = 0; i < n; i++) { const d = edge(i), e = edge(i + 1); draw(mid + d * half, mid + e * half, high(d), high(e), d, e); }
    return { mid, spring };
  };
  /** The thickness of the wall around arch k, seen from inside the opening, or from outside where the arch stands alone. */
  const thick = (f: Faces, k: number) => {
    const s = which ? 1 : -1, over = (v: number, w: number) => along(w, s * v, s * Math.sqrt(Math.max(0, 1 - v * v)));
    const { mid, spring } = arch(k, (a, b, p, q, d, e) => f.add([at(a, p, r), at(b, q, r), at(b, q, inner), at(a, p, inner)], [over(d, a), over(e, b), over(e, b), over(d, a)]));
    for (const j of [-1, 1]) { const a = mid + j * half, way = along(a, s * j, 0); f.add([at(a, foot, r), at(a, foot, inner), at(a, spring, inner), at(a, spring, r)], [way, way, way, way]); }
  };
  /** The wall of the room behind arch k. */
  const room = (f: Faces, k: number) => {
    for (let i = 0; i < 8; i++) { const a = arches.first + (k - 0.5 + i / 8) * step, b = a + step / 8; f.add([at(a, foot, inner), at(b, foot, inner), at(b, top, inner), at(a, top, inner)], [out(a), out(b), out(b), out(a)]); }
  };
  const door = (m: Mason, k: number, far: number, paint: Paint) => { const a = arches.first + k * step; m.door({ at: at(a, foot, far + 0.05), size: [0.95, 1.9], paint, turn: a }); };
  return { x, r, foot, top, step, half, at, out, along, arch, thick, room, door };
}

/**
 * One of the twins. The first is a wall with nine arches cut out of it. The second is what was cut out:
 * the same nine arches, standing alone. Push one into the other and they would close.
 */
export function tower(m: Mason, which: 0 | 1) {
  const { x, r, foot, top, step, half, at, out, along, arch, thick, room, door } = kit(which), { solid, lit } = PAINT[which], { arches } = TOWER;
  const face = new Faces(), side = new Faces(), inside = new Faces();
  m.drum({ at: [x, BASE.h, 0], radius: r + 0.7, height: foot - BASE.h, paint: solid });
  for (let k = 0; k < arches.count; k++) {
    const { mid } = arch(k, (a, b, p, q) => face.add(which ? [at(a, foot, r), at(b, foot, r), at(b, q, r), at(a, p, r)] : [at(a, p, r), at(b, q, r), at(b, top, r), at(a, top, r)], [out(a), out(b), out(b), out(a)]));
    if (which) { thick(side, k); if (k < BAYS) door(m, k, r, "door"); }
    else for (let i = 0; i < 4; i++) {
      // Between two arches the wall is whole. In the other tower there is nothing at all.
      const wide = (step - 2 * half) / 4, a = mid + half + wide * i, b = a + wide;
      face.add([at(a, foot, r), at(b, foot, r), at(b, top, r), at(a, top, r)], [out(a), out(b), out(b), out(a)]);
    }
    if (k >= BAYS) { room(inside, k); if (!which) thick(inside, k); }
  }
  m.add(face.geometry(), solid).add(inside.geometry(), lit);
  if (which) m.add(side.geometry(), solid);
  // The roof, and teeth that would fit into each other too.
  m.drum({ at: [x, top, 0], radius: r + 0.35, height: ROOF - top, paint: solid });
  const teeth = arches.count * 2, turn = 360 / teeth;
  for (let i = 0; i < teeth; i++) if (i % 2 === which) {
    const a = arches.first + (i - 0.5) * turn, ring = new Faces(), y = ROOF, h = 0.75, far = r + 0.35, near = far - 0.7, cut = 6, up: P = [0, 1, 0];
    for (let j = 0; j < cut; j++) {
      const p = a + (turn * j) / cut, q = p + turn / cut, inward = (v: number) => out(v).map((c) => -c) as P;
      ring.add([at(p, y, far), at(q, y, far), at(q, y + h, far), at(p, y + h, far)], [out(p), out(q), out(q), out(p)]);
      ring.add([at(p, y, near), at(q, y, near), at(q, y + h, near), at(p, y + h, near)], [inward(p), inward(q), inward(q), inward(p)]);
      ring.add([at(p, y + h, far), at(q, y + h, far), at(q, y + h, near), at(p, y + h, near)], [up, up, up, up]);
    }
    for (const [v, k] of [[a, -1], [a + turn, 1]] as const) { const way = along(v, k, 0); ring.add([at(v, y, far), at(v, y, near), at(v, y + h, near), at(v, y + h, far)], [way, way, way, way]); }
    m.add(ring.geometry(), solid);
  }
  // The mast the pointer turns on.
  const [px, py, pz] = PIVOTS[which];
  m.box({ at: [px, ROOF, pz - 1], size: [1.9, 0.5, 1.9], paint: solid }).box({ at: [px, ROOF + 0.5, pz - 1], size: [0.7, py - ROOF - 0.1, 0.7], paint: solid });
}

/** Four arches face us, like the four parts of a finding. */
export const BAYS = 4;
/** The room behind one of them, with its light on or off. */
export function bay(m: Mason, which: 0 | 1, k: number, on: boolean) {
  const { thick, room, door } = kit(which), f = new Faces();
  room(f, k);
  if (!which) { thick(f, k); door(m, k, TOWER.inner, "ink"); }
  m.add(f.geometry(), on ? PAINT[which].lit : PAINT[which].deep);
}

/** The pointer: an arrow as long as the tower is wide. It lies along x, pointing right, around its own middle. */
export function pointer(m: Mason) {
  const shape: [number, number][] = [[4.4, 0], [1.3, 2.4], [1.3, 0.72], [-3.6, 0.72], [-3.6, -0.72], [1.3, -0.72], [1.3, -2.4]];
  m.slab({ at: [0, 0, 0], shape: shape.reverse(), depth: 0.8, middle: true, paint: "bone" });
  m.add(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 32).rotateX(Math.PI / 2), "ink");
}

/** What it all stands on, the stair up to it, and the column of the dish. */
export function base(m: Mason, paint: Paint, step: Paint) {
  const { h, left, right, back, front } = BASE;
  m.box({ at: [(left + right) / 2, 0, (back + front) / 2], size: [right - left, h, front - back], paint });
  m.box({ at: [(LEDGE.left + LEDGE.right) / 2, 0, (front + LEDGE.front) / 2], size: [LEDGE.right - LEDGE.left, LEDGE.h, LEDGE.front - front], paint: step });
  const [x, y, z] = DISH.at;
  m.box({ at: [x, h, z], size: [2.2, 0.5, 2.2], paint: "sandstone" }).drum({ at: [x, h + 0.5, z], radius: 0.8, top: 0.42, height: y - h - 1.05, paint: "sandstone" });
}
/** The dish: brass, on a ball. Zero is the middle of its top. */
export function dish(m: Mason) {
  m.drum({ at: [0, -0.3, 0], radius: DISH.r, height: 0.3, paint: "marigold" }).drum({ at: [0, 0, 0], radius: DISH.r - 0.55, height: 0.02, paint: "line" }).drum({ at: [0, 0.01, 0], radius: DISH.r - 0.75, height: 0.02, paint: "marigold" });
  m.add(new THREE.SphereGeometry(0.62, 24, 16).translate(0, -0.55, 0), "sandstone");
}

/** The posts each cup hangs between. */
export function posts(m: Mason) {
  for (const v of VERDICTS) for (const k of [-1, 1]) {
    const [x, y, z] = CUPS[v], px = x + k * (CUP.r + 0.75);
    m.box({ at: [px, LEDGE.h, z], size: [0.7, y - LEDGE.h + 0.3, 1.2], paint: "sandstone" });
  }
}
/** A cup. Zero is its axle. */
export function cup(m: Mason, paint: Paint) {
  const { r, low } = CUP, wall = 0.26, from = Math.asin(low / r), line: THREE.Vector2[] = [], n = 20;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + ((Math.PI / 2 - from) * i) / n; line.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * (r + wall)), Math.sin(a) * (r + wall))); }
  for (let i = n; i >= 0; i--) { const a = -Math.PI / 2 + ((Math.PI / 2 - from) * i) / n; line.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r)); }
  m.add(new THREE.LatheGeometry(line, 64), paint);
  for (const k of [-1, 1]) m.box({ at: [k * (r + 0.1), -low - 0.6, 0], size: [0.3, low + 0.95, 0.9], paint }).add(new THREE.CylinderGeometry(0.24, 0.24, 1.1, 20).rotateZ(Math.PI / 2).translate(k * (r + 0.7), 0, 0), "line");
}

/** The way in: an aqueduct, and a last stone that sticks out so the marble can jump. */
export function wayIn(m: Mason) {
  const pier = WAY[WAY.length - 2], lip = WAY[WAY.length - 1];
  m.aqueduct({ points: WAY.slice(0, -1), radius: RADIUS, ground: 0, paint: "sandstone", span: 8, thick: 2.4 });
  m.channel({ points: [pier, lip], radius: RADIUS, paint: "sandstone" });
  m.slab({ at: [pier[0], pier[1] - RADIUS - 0.4, pier[2]], shape: [[-0.2, 0], [3.4, 0.2], [-0.2, -3]], depth: 1.3, middle: true, paint: "sandstone" });
}
/** The way out: one channel in front of all three cups, on a low wall. The names of the cups stand on it. */
export function wayOut(m: Mason) {
  const { from, to, y, end, z } = OUT, long = to - from, points = Array.from({ length: 9 }, (_, i): P => [from + (long * i) / 8, y + ((end - y) * i) / 8, z]);
  m.channel({ points, radius: RADIUS, paint: "sandstone" });
  m.box({ at: [from + 0.2, 0, z], size: [0.4, y + 0.05, 2.7], paint: "sandstone" });
  m.slab({ at: [from, 0, z + 1.36], shape: [[0, 0], [long, 0], [long, end - RADIUS - 0.34], [0, y - RADIUS - 0.34]], depth: 2.72, paint: "sandstone" }).box({ at: [from + long / 2 - 0.3, 0, z], size: [long + 0.6, 0.35, 3.6], paint: "brick" });
  for (let x = 22; x < to; x += 5.4) m.door({ at: [x, 0.35, z + 1.36], size: [0.6, 1.05] });
}
