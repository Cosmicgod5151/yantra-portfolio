// Lays grains on the airliner the way it is seen: only on skin that faces us and isn't hidden, evenly, with a
// neat row along every edge and a thin dark line where one part passes in front of another.
import { paint, parts, pose } from "./airliner.mjs";

/** The size of a cell of the picture we test against, in units. */
const CELL = 0.07, W = 900, H = 760;
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

/** The same "random" numbers every time. */
export function randomFrom(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Where a point lands on the picture, in units right of and above the aircraft's middle, and how far away it is. */
export function lens({ eye, right, up, back, at }) {
  const away = Math.hypot(...eye.map((v, i) => v - at[i]));
  const raw = (p) => { const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]], z = -dot(d, back), k = away / z; return [dot(d, right) * k, dot(d, up) * k, z]; };
  const mid = raw(at);
  return (p) => { const [x, y, z] = raw(p); return [x - mid[0], y - mid[1], z]; };
}

/** Every speck of skin that we can see, with its place on the picture (x, y), its distance to the nearest edge and its paint. */
export function skin({ flight, camera }) {
  const turn = pose(flight), see = lens({ ...camera, at: flight.at }), random = randomFrom(5);
  const cell = (x, y) => { const i = Math.floor(x / CELL + W / 2), j = Math.floor(y / CELL + H / 2); return i < 1 || j < 1 || i >= W - 1 || j >= H - 1 ? -1 : j * W + i; };

  // Every part, finely sampled. The nearest thing in each cell of the picture is what we see there.
  const near = new Float32Array(W * H).fill(Infinity), who = new Int16Array(W * H).fill(-1), all = parts(), names = [...new Set(all.map((p) => p.name))], specks = [], fine = CELL * 0.75;
  for (const part of all) {
    const id = names.indexOf(part.name), nu = Math.ceil((part.size[0] * flight.scale) / fine), nv = Math.ceil((part.size[1] * flight.scale) / fine);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = (i + random()) / nu, v = (j + random()) / nv, own = part.at(u, v), p = turn(own), [x, y, z] = see(p), c = cell(x, y);
      if (c < 0) continue;
      if (z < near[c]) { near[c] = z; who[c] = id; }
      specks.push({ part, id, own, p, x, y, z, c, u, v });
    }
  }
  // Small holes in the picture belong to what is around them.
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const c = j * W + i;
    if (who[c] >= 0) continue;
    for (const [a, b] of [[c - 1, c + 1], [c - W, c + W]]) if (who[a] >= 0 && who[a] === who[b]) { who[c] = who[a]; near[c] = near[a]; }
  }
  /** Does this bit of skin face up, front or down? The height of its normal, -1 to 1. */
  const facing = (s) => {
    const e = 1e-3, q = turn(s.part.at(Math.min(1, s.u + e), s.v)), r = turn(s.part.at(s.u, Math.min(1, s.v + e))), a = q.map((v, i) => v - s.p[i]), b = r.map((v, i) => v - s.p[i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1;
    return (dot(n, camera.back) < 0 ? -n[1] : n[1]) / l;
  };
  // How far a speck is from the edge of its part, up to a little. Then the nearest thing right around it, so nothing behind shows through a gap.
  const REACH = 9, edge = (c, id) => {
    let best = REACH;
    for (let j = -REACH; j <= REACH; j++) for (let i = -REACH; i <= REACH; i++) { const o = c + j * W + i; if (o >= 0 && o < who.length && who[o] !== id) best = Math.min(best, Math.hypot(i, j)); }
    return best * CELL;
  };
  const front = (c) => { let z = Infinity; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) z = Math.min(z, near[c + j * W + i] ?? Infinity); return z; };
  const seen = [];
  for (const s of specks) {
    if (who[s.c] !== s.id || s.z > front(s.c) + 0.7) continue;
    s.edge = edge(s.c, s.id);
    if (s.edge < CELL * 1.2) continue;
    const look = paint(s.part.kind, s.own, facing(s), s.u, s.v);
    if (look) seen.push(Object.assign(s, look));
  }
  for (let i = seen.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [seen[i], seen[j]] = [seen[j], seen[i]]; }
  return seen;
}

/**
 * Chooses count specks, far apart first, then closer and closer. So any number of them is spread evenly, and they
 * can be used in this order. apart says how much room one of them asks for: 1 is normal.
 */
export function spread(seen, count, { from = 2, apart = () => 1 } = {}) {
  const taken = [], used = new Set(), BIN = 0.5, bins = new Map(), key = (i, j) => (i + 512) * 4096 + j + 512;
  const free = (s, r) => {
    const n = Math.ceil(r / BIN), bx = Math.floor(s.x / BIN), by = Math.floor(s.y / BIN);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const o of bins.get(key(bx + i, by + j)) ?? []) if ((o.x - s.x) ** 2 + (o.y - s.y) ** 2 < r * r) return false;
    return true;
  };
  for (let r = from; taken.length < count && r > 0.04; r *= r > 0.4 ? 0.7 : 0.93) for (const s of seen) {
    if (taken.length === count) break;
    if (used.has(s) || !free(s, r * apart(s))) continue;
    used.add(s);
    taken.push(s);
    const k = key(Math.floor(s.x / BIN), Math.floor(s.y / BIN));
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(s);
  }
  return taken;
}

/** The grains of the aircraft. Rows along the edges are a little denser, so every outline is crisp. */
export const lay = ({ flight, camera, count }) => spread(skin({ flight, camera }), count, { apart: (s) => (s.edge < CELL * 2.4 ? 0.84 : 1) / Math.sqrt(s.dense) });
