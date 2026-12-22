// The eight buildings. Each one is a letter with one idea of its own: a gate, a double stair, two towers
// and a bridge, a column, an arch with a buttress, a folded wall, a second gate and a half drum.
// Letters are drawn as front elevations (x to the right, y up, from the plot's left foot) and given depth.
// Doors, steps and slits are the size of a person, so everything else feels enormous.
// Each building can also be built "plain": just its walls, for the shadow it throws.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import type { Plot } from "./plan";

type P = [x: number, y: number];
/** A corner, with a radius if it is rounded. */
type C = [x: number, y: number, r?: number];

/** A polygon whose corners can be rounded. */
function round(points: C[]): P[] {
  const out: P[] = [], n = points.length;
  points.forEach(([x, y, r], i) => {
    if (!r) { out.push([x, y]); return; }
    const unit = ([a, b]: C): P => { const l = Math.hypot(a - x, b - y); return [(a - x) / l, (b - y) / l]; };
    const u = unit(points[(i + n - 1) % n]), v = unit(points[(i + 1) % n]), half = Math.acos(u[0] * v[0] + u[1] * v[1]) / 2;
    const cut = r / Math.tan(half), far = r / Math.sin(half), m: P = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...m);
    const cx = x + (m[0] / l) * far, cy = y + (m[1] / l) * far, a = Math.atan2(y + u[1] * cut - cy, x + u[0] * cut - cx);
    let turn = Math.atan2(y + v[1] * cut - cy, x + v[0] * cut - cx) - a;
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    const k = Math.max(4, Math.ceil(Math.abs(turn) / 0.08));
    for (let j = 0; j <= k; j++) out.push([cx + Math.cos(a + (turn * j) / k) * r, cy + Math.sin(a + (turn * j) / k) * r]);
  });
  return out;
}
/** A flight between two points: along first, then up or down. */
function flight(a: P, b: P, n: number): P[] {
  const out: P[] = [a], on = (i: number, k: number) => a[k] + ((b[k] - a[k]) * i) / n;
  for (let i = 0; i < n; i++) out.push([on(i + 1, 0), on(i, 1)], [on(i + 1, 0), on(i + 1, 1)]);
  return out;
}
/** Points along a circle, in degrees: 0 is right, 90 is up. */
const bend = (x: number, y: number, r: number, from: number, to: number, n = 40): P[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
const vec = (p: P[]) => p.map(([x, y]) => new THREE.Vector2(x, y));

/** Building on one plot, in the plot's own measures. z is 0 at the front wall and goes negative towards the back. */
class Site {
  constructor(readonly m: Mason, readonly p: Plot, readonly paint: Paint) {}
  /** An elevation given depth. */
  wall(points: P[], { holes = [], z = 0, d = this.p.d, paint = this.paint }: { holes?: P[][]; z?: number; d?: number; paint?: Paint } = {}) {
    const s = new THREE.Shape(vec(points));
    s.holes.push(...holes.map((h) => new THREE.Path(vec(h))));
    this.m.slab({ at: [this.p.x, this.p.y, this.p.z + z], shape: s, depth: d, paint });
    return this;
  }
  /** The inside faces of an opening, along a line of corners. By day they match the wall; at night they are lit from within. */
  lining(line: P[], { z = 0, d = this.p.d, closed = false } = {}) {
    const pts = closed ? [...line, line[0]] : line, v: number[] = [], n: number[] = [], { x, y } = this.p, front = this.p.z + z;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l, o = 0.012;
      const quad = [[ax, ay, 0], [bx, by, 0], [bx, by, -d], [ax, ay, 0], [bx, by, -d], [ax, ay, -d]];
      for (const [qx, qy, qz] of quad) { v.push(x + qx + nx * o, y + qy + ny * o, front + qz); n.push(nx, ny, 0); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    this.m.add(g, `${this.paint}In` as Paint);
    return this;
  }
  /** A block. x is its left side, z its front. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, paint = this.paint) {
    this.m.box({ at: [this.p.x + x + w / 2, this.p.y + y, this.p.z + z - d / 2], size: [w, h, d], paint });
    return this;
  }
  /** An arched doorway on the front wall, with a stone doorstep. */
  door(x: number, y = 0, { z = 0, size = [1, 2.1] as [number, number], step = true } = {}) {
    this.m.door({ at: [this.p.x + x, this.p.y + y, this.p.z + z], size });
    if (step) this.block(x - size[0] * 0.95, y, z + 0.7, size[0] * 1.9, 0.28, 0.7);
    if (!y) this.light(x, z + (step ? 0.7 : 0), size[0]);
    return this;
  }
  /** What a lit doorway throws on the ground at night: a flat wedge with hard edges. */
  light(x: number, z: number, w: number) {
    const { x: X, y: Y, z: Z } = this.p, a = w * 0.5, b = w * 1.2, far = z + 2.8, v = (px: number, pz: number) => [X + px, Y + 0.02, Z + pz];
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([...v(x - a, z), ...v(x - b, far), ...v(x + a, z), ...v(x + a, z), ...v(x - b, far), ...v(x + b, far)], 3));
    this.m.add(g, "spill");
    return this;
  }
  /** A doorway on a wall that faces right, seen inside an opening. lean is how far the wall tips per unit of height. */
  sideDoor(x: number, y: number, z = -this.p.d / 2, size: [number, number] = [1, 2], lean = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-size[0] / 2, 0), new THREE.Vector2(size[0] / 2, 0)]).lineTo(size[0] / 2, size[1] - size[0] / 2).absarc(0, size[1] - size[0] / 2, size[0] / 2, 0, Math.PI, false);
    const g = new THREE.ShapeGeometry(s, 14).rotateY(Math.PI / 2), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setX(i, 0.04 + a.getY(i) * lean);
    this.m.add(g.translate(this.p.x + x, this.p.y + y, this.p.z + z), "door");
    return this;
  }
  /** Narrow windows. Lit ones turn marigold at night. */
  slits(places: P[], { lit = [] as number[], size = [0.32, 1.25] as [number, number], z = 0 } = {}) {
    places.forEach(([x, y], i) => this.m.add(new THREE.PlaneGeometry(...size).translate(this.p.x + x, this.p.y + y + size[1] / 2, this.p.z + z + 0.02), lit.includes(i) ? "door" : DARK[this.paint] ?? "ink"));
    return this;
  }
  /** Steps in front of the building, rising towards it. */
  stoop(x: number, w: number, h: number, n: number, { z = 0, tread = 0.55 } = {}) {
    for (let i = 0; i < n; i++) this.block(x, 0, z + tread * (n - i), w, (h * (i + 1)) / n, tread * (n - i));
    return this;
  }
}
/** The colour of an opening nobody has lit. */
const DARK: Partial<Record<Paint, Paint>> = { cobalt: "cobaltDeep", bone: "boneDeep", plum: "plumDeep", mint: "mintDeep", brick: "brickDeep" };

/** The first gate: two leaning legs, a gallery across them, and steps up to a passage you could walk through. */
function A(m: Mason, p: Plot, paint: Paint, plain = false) {
  const s = new Site(m, p, paint), { w, h, d } = p, big = h > 20;
  const lean = (w - 3.2) / 2, foot = 2.55, neck = big ? 1.75 : 1.9;
  const inner = (y: number) => (lean * y) / h + foot + ((neck - foot) * y) / h;
  const b0 = h * (big ? 0.335 : 0.35), b1 = b0 + (big ? 3.3 : 2.35), apex = h * (big ? 0.85 : 0.83), mid = w / 2, floor = big ? 1.4 : 0;
  const passage: P[] = big
    ? [[inner(b0 - 1), b0 - 1], [inner(b0 - 1) + 0.45, b0 - 1], [inner(b0 - 1) + 0.45, b0 - 0.5], [inner(b0 - 1) + 0.9, b0 - 0.5], [inner(b0 - 1) + 0.9, b0]]
    : bend(mid, b0 - 1.55, mid - inner(b0 - 1.55), 180, 90, 14);
  const across = passage.map(([x, y]): P => [w - x, y]).reverse();
  const slot = Math.max(0.14, mid - inner(apex)), tip = (lean + neck - foot) / h;
  s.wall([[0, 0], [foot, 0], ...passage, ...across, [w - foot, 0], [w, 0], [w - lean, h], [lean, h]],
    { holes: [[[inner(b1), b1], [w - inner(b1), b1], [mid + slot, apex], [mid - slot, apex]]] });
  if (plain) return;
  s.lining([[inner(b1), b1], [w - inner(b1), b1], [mid + slot, apex], [mid - slot, apex]], { closed: true }).lining([[foot, 0], ...passage, ...across, [w - foot, 0]].reverse() as P[]);
  s.block(inner(b1) - 0.35, b1 - 0.3, 0.3, w - 2 * inner(b1) + 0.7, 0.3, 0.3);
  if (big) {
    s.stoop(foot + 0.1, w - 2 * foot - 0.2, floor, 4).block(foot + 0.1, 0, 0, w - 2 * foot - 0.2, floor, d);
    s.door(1.35).sideDoor(inner(floor), floor, -d / 2, [1, 2], tip);
    s.slits([[mid - 1.05, b0 + 1.05], [mid, b0 + 1.05], [mid + 1.05, b0 + 1.05]], { lit: [0, 1, 2], size: [0.42, 1.1] });
    s.slits([[1.65, 0.15], [2.15, 0.29], [2.95, 0.52], [3.4, 0.66]].map(([x, k]): P => [w - x, h * k]), { lit: [1] });
    s.sideDoor(inner(b1), b1, -d / 2, [0.9, 1.8], tip);
  } else {
    // A stair climbs through the second gate, from the front to the back.
    for (let i = 0; i < 6; i++) s.block(foot + 0.05, 0, -0.4 - i * 0.6, w - 2 * foot - 0.1, 0.38 * (i + 1), d - 0.4 - i * 0.6);
    s.door(1.4).slits([[mid - 0.75, b0 + 0.72], [mid + 0.75, b0 + 0.72]], { lit: [0, 1], size: [0.4, 0.95] }).slits([[w - 1.75, 3.6]]);
  }
}

/** The double stair: one flight runs down the letter's own back, another climbs to it from the ground. */
function S(m: Mason, p: Plot, paint: Paint, plain = false) {
  const s = new Site(m, p, paint), { w, h, d } = p, t = 2.5, slab = 2.7, high = h * 0.63, low = h * 0.455, lip = h * 0.24;
  s.wall(round([
    [0, 0, 1.4], [w, 0, 2.4], ...flight([t, high], [w, low], 9).reverse(),
    [t, h - slab, 0.6], [w - t, h - slab], [w - t, h - lip], [w, h - lip], [w, h, 1.4], [0, h, 2.4],
    ...flight([w - t, h - high - 0.2], [0, h - low - 0.2], 9).reverse(), [w - t, slab, 0.6], [t, slab], [t, lip], [0, lip],
  ]));
  if (plain) return;
  s.lining([[w - t, h - slab], [t, h - slab], [t, high], ...flight([t, high], [w, low], 9)]);
  s.lining([[0, lip], [t, lip], [t, slab], [w - t, slab], [w - t, h - high - 0.2], ...flight([w - t, h - high - 0.2], [0, h - low - 0.2], 9)]);
  s.sideDoor(t, high, -d / 2).sideDoor(t, slab, -d / 2, [1, 2]);
  // The lower flight, along the front.
  for (let i = 0; i < 7; i++) s.block(1.3 + i * 0.42, 0, 1, 0.42 * (7 - i) + 1.5, 0.385 * (i + 1), 1);
  s.door(5, 2.7, { step: false });
  s.slits([[1.2, h * 0.86], [1.2, h * 0.72], [1.2, h * 0.58]], { lit: [1] }).slits([[w - 1.2, h * 0.3]], { lit: [0] });
}

/** Two towers and the bridge between them. */
function H(m: Mason, p: Plot, paint: Paint, plain = false) {
  const s = new Site(m, p, paint), { w, h, d } = p, t = 2.65, y = h * 0.4, top = y + 3.2;
  s.wall([[0, 0], [t, 0], [t, h], [0, h]]).wall([[w - t, 0], [w, 0], [w, h], [w - t, h]]);
  s.wall([[t, y - 1], ...bend(w / 2, y - 1, w / 2 - t, 180, 0, 28), [w - t, y - 1], [w - t, top], [t, top]], { z: plain ? 0 : -0.7, d: plain ? d : d - 1.4 });
  if (plain) return;
  s.lining([[w - t, 0], [w - t, y - 1]]).lining([[t, y - 1], [t, 0]]).lining(bend(w / 2, y - 1, w / 2 - t, 0, 180, 28), { z: -0.7, d: d - 1.4 });
  s.block(t, top, -0.7, w - 2 * t, 0.55, 0.35);
  s.door(t / 2).door(w - t / 2).sideDoor(t, top, -d / 2 - 0.15);
  s.slits([0.24, 0.36, 0.6, 0.72, 0.84].map((k): P => [t / 2, h * k]), { lit: [2] });
  s.slits([0.3, 0.42, 0.54, 0.78].map((k): P => [w - t / 2, h * k]), { lit: [0, 3] });
}

/** A column with a ramp winding round it, from the plinth to a door under the capital. */
function I(m: Mason, p: Plot, paint: Paint, plain = false) {
  const s = new Site(m, p, paint), { w, h, d } = p, x = p.x + w / 2, z = p.z - d / 2, r = 1.6, foot = 2.3, head = h - 3;
  if (plain) {
    const half: P[] = [[w, 0], [w, 1.3], [w - 0.5, 1.3], [w - 0.5, foot], [w / 2 + r, foot], [w / 2 + r, head], [w - 0.5, head], [w - 0.5, head + 1.4], [w, head + 1.4], [w, h]];
    s.wall([...half, ...half.map(([a, b]): P => [w - a, b]).reverse()]);
    return;
  }
  s.block(0, 0, 0, w, 1.3, d).block(0.5, 1.3, -0.5, w - 1, 1, d - 1);
  m.drum({ at: [x, p.y + foot, z], radius: r, height: head - foot, paint });
  s.block(0.9, head, -0.9, w - 1.8, 0.7, d - 1.8).block(0.5, head + 0.7, -0.5, w - 1, 0.7, d - 1).block(0, head + 1.4, 0, w, 1.6, d);
  const turns = Math.round((head - foot) / 4.6) + 0.4, climb = head - foot - 1.4;
  winding(m, paint, [x, p.y + foot, z], { r, out: 0.62, thick: 0.55, climb, turns, from: -0.2 });
  s.door(w / 2, foot, { z: -d / 2 + r + 0.02, step: false, size: [0.9, 1.8] });
  s.stoop(w / 2 - 0.9, 1.8, 1.3, 4, { tread: 0.4 }).block(w / 2 - 0.9, 1.3, 0, 1.8, 0.5, 0.5);
}
/** A ramp round a drum, with a thin line of shade under it. from is where it starts, in turns from the right. */
function winding(m: Mason, paint: Paint, [x, y, z]: [number, number, number], { r, out, thick, climb, turns, from }: { r: number; out: number; thick: number; climb: number; turns: number; from: number }) {
  const n = Math.round(turns * 48), at = (i: number, radius: number, down: number): number[] => {
    const a = -(from + (turns * i) / n) * 2 * Math.PI;
    return [x + Math.cos(a) * radius, y + (climb * i) / n - down, z + Math.sin(a) * radius];
  };
  const strip = (color: Paint, one: (i: number) => number[], two: (i: number) => number[], up: boolean) => {
    const v: number[] = [], k: number[] = [];
    for (let i = 0; i < n; i++) {
      v.push(...one(i), ...two(i), ...one(i + 1), ...two(i), ...two(i + 1), ...one(i + 1));
      for (const j of [i, i, i + 1, i, i + 1, i + 1]) { const a = -(from + (turns * j) / n) * 2 * Math.PI; k.push(...(up ? [0, 1, 0] : [Math.cos(a), 0, Math.sin(a)])); }
    }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    m.add(g.setAttribute("normal", new THREE.Float32BufferAttribute(k, 3)), color);
  };
  strip(paint, (i) => at(i, r, 0), (i) => at(i, r + out, 0), true);
  strip(paint, (i) => at(i, r + out, 0), (i) => at(i, r + out, thick), false);
  strip("mintDeep", (i) => at(i, r + 0.02, thick), (i) => at(i, r + 0.02, thick + 0.4), false);
}

/** An arch on a tall stem, held up by a buttress. */
function R(m: Mason, p: Plot, paint: Paint, plain = false) {
  const s = new Site(m, p, paint), { w, h, d } = p, t = 2.6, under = h * 0.43, r = (h - under) / 2, cx = w - 0.3 - r, cy = h - r, ri = r - 2.4;
  s.wall([
    [0, 0], [t, 0], [t, under - 2.4], ...bend(t + 0.6, under - 2.4, 0.6, 180, 15, 10), [w - 2.8, 0], [w, 0], [w - 1.85, under + 0.6],
    ...bend(cx, cy, r, -50, 90, 48), [0, h],
  ], { holes: [[[t, cy - ri], ...bend(cx, cy, ri, -90, 90), [t, cy + ri]]] });
  if (plain) return;
  s.lining([[t, cy - ri], ...bend(cx, cy, ri, -90, 90), [t, cy + ri]], { closed: true });
  s.lining([[w - 2.8, 0], ...bend(t + 0.6, under - 2.4, 0.6, 15, 180, 10), [t, under - 2.4], [t, 0]]);
  s.door(t / 2).sideDoor(t, 0).sideDoor(t, cy - ri, -d / 2, [0.9, 1.8]);
  s.slits([[t / 2, h * 0.27], [t / 2, h * 0.47], [t / 2, h * 0.67]], { lit: [1] }).slits([[w - 1.75, 2]]);
}

/** A crown: two deep valleys open to the sky, a flat keystone between them for the marble, and a door in each foot. */
function W(m: Mason, p: Plot, paint: Paint, plain = false) {
  const s = new Site(m, p, paint), { w, h, d } = p, t = 2.15, peak = 1.3, f0 = 1.7, f1 = 3.75, mid = w / 2, v = h * 0.33, n = h * 0.41, vx = 3.35;
  s.wall([[f0, 0], [f1, 0], [mid, n], [w - f1, 0], [w - f0, 0], [w, h], [w - t, h], [w - vx + 0.25, v], [w - vx - 0.25, v], [mid + peak, h], [mid - peak, h], [vx + 0.25, v], [vx - 0.25, v], [t, h], [0, h]]);
  if (plain) return;
  s.lining([[w - f1, 0], [mid, n], [f1, 0]]);
  s.door((f0 + f1) / 2, 0, { size: [0.95, 2] }).door(w - (f0 + f1) / 2, 0, { size: [0.95, 2] });
  // A lookout under the keystone, and stairs that end at a door in each valley.
  s.slits([[mid - 0.55, h * 0.8], [mid + 0.55, h * 0.8]], { lit: [0, 1], size: [0.4, 1.1] });
  s.slits([[1.05, h * 0.8], [1.45, h * 0.6], [1.85, h * 0.4], [w - 1.05, h * 0.8], [w - 1.45, h * 0.6], [w - 1.85, h * 0.4]], { lit: [1, 5] });
  for (const x of [vx, w - vx]) for (let i = 0; i < 3; i++) s.block(x - 0.5 + i * 0.12, v + i * 0.3, -0.5 - i * 0.5, 1 - i * 0.24 + i * 0.3, 0.3, d - 1 - i * 0.5);
}

/** A half drum lying on its side, with an instrument's marks round its rim. */
function D(m: Mason, p: Plot, paint: Paint, plain = false) {
  const s = new Site(m, p, paint), { w, h, d } = p, t = 2.6, r = h / 2, cx = w - r, ri = r - 2.55;
  s.wall([[0, 0], ...bend(cx, r, r, -90, 90, 72), [0, h]], { holes: [[[t, r - ri], ...bend(cx, r, ri, -90, 90), [t, r + ri]]] });
  if (plain) return;
  s.lining([[t, r - ri], ...bend(cx, r, ri, -90, 90), [t, r + ri]], { closed: true });
  for (let i = 1; i < 12; i++) {
    const a = ((i * 15 - 90) * Math.PI) / 180, long = i % 3 ? 0.55 : 1.05, at = r - 0.28 - long / 2;
    m.add(new THREE.PlaneGeometry(long, i % 3 ? 0.13 : 0.2).rotateZ(a).translate(p.x + cx + Math.cos(a) * at, p.y + r + Math.sin(a) * at, p.z + 0.03), "mintDeep");
  }
  s.door(t / 2).sideDoor(t, r - ri, -d / 2, [0.9, 1.8]).slits([[t / 2, h * 0.5]], { lit: [0] });
}

export const BUILD: Record<string, (m: Mason, p: Plot, paint: Paint, plain?: boolean) => void> = { A, S, H, I, R, W, D };
