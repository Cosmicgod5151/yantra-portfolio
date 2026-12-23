// The marble's way down, and the moment of everything it touches. Every instrument asks this file "when",
// so what you see always answers the marble.
import type { V3 } from "@/engine/contract";
import { RADIUS, Track } from "@/engine/track";
import { PLAN, type Plan } from "./plan.mjs";

/** Down flight j, one hop for every giant step, onto the next landing. */
function descend(t: Track, p: Plan, j: number) {
  const from = p.tip(j), to = p.tip(j + 1), n = p.steps, w = (to - from) / (n - 1), h = (p.floor(j) - p.floor(j + 1)) / n, z = p.lane(j);
  for (let i = 1; i <= n; i++) t.hop([i < n ? from + w * (i - 0.5) : to + p.dir(j + 1) * 1.8, p.floor(j) - h * i + RADIUS, z], 0.1, { voice: "stone", step: (j % 2 ? 0 : 1) + 6 - i, force: i === n ? 0.62 : 0.34 });
  return t;
}
/** A stretch of floor: [distance from the tip, z from the lane it arrives in], both in units. */
type Floor = [d: number, z: number];
/** then: a second stretch at its own speed, so the marble is never out of sight behind stone for long. */
const WAYS: { way: Floor[]; seconds: number; then?: { way: Floor[]; seconds: number } }[] = [
  { way: [], seconds: 0 },
  // 1. Along the front of the gate, in through the door, and back behind it.
  { way: [[3.4, 3.2], [7, 7.2], [10.6, 7.6], [12.5, 5.2], [12.4, 1.8]], seconds: 2.15, then: { way: [[10.6, -1.3], [7, -1.9], [3.8, -0.6], [2.8, 3.4], [1.2, 7]], seconds: 1.55 } },
  // 2. Past the slots and back.
  { way: [[4, 0.6], [10, 1], [16.4, 1], [19.2, 4], [16.4, 7], [8, 7], [1.2, 7]], seconds: 3.6 },
  // 3. Past one lamp, under the globe, past the other.
  { way: [[3.4, 1.4], [6.4, 3.6], [12.4, 4.4], [18, 4], [20.2, 6], [17.6, 8.2], [9, 7.8], [1.2, 7]], seconds: 3.7 },
  // 4. Into the shelf's end, then along it.
  { way: [[3.6, 1.6], [6, 3.4], [16.6, 3.5], [19.4, 5.4], [16.6, 7.4], [8, 7.2], [1.2, 7]], seconds: 3.7 },
  // 5. Along the ruler under the drawing.
  { way: [[4, 0.6], [16.8, 0.6], [19.8, 3.8], [16.6, 7], [8, 7], [1.2, 7]], seconds: 3.6 },
  // 6. Along the foot of the tablet.
  { way: [[4, 0.8], [16.6, 0.8], [19.4, 3.9], [16.6, 7], [8, 7], [1.2, 7]], seconds: 3.6 },
  // 7. Round the scales.
  { way: [[4, 1.6], [8, 4.2], [16.4, 4.2], [19.4, 6], [16.6, 8], [8, 7.6], [1.2, 7]], seconds: 3.8 },
];

export interface Way { path: V3[]; pace: number[]; marks: Record<string, number>; seconds: number }

function lay(p: Plan) {
  const t = new Track([0, 0, 0]), at: Record<string, number> = {}, end = p.left[1] - 3.4;
  // Along the rim, where the question is picked.
  t.touch({ voice: "wood", step: 0, force: 0.3 }).roll([[8, -0.15, 0], [15, -0.3, 0], [end, -0.5, 0]], { seconds: 4.8, enter: 4.8, leave: 5 });
  t.hop([p.left[1] - 0.9, p.rim + RADIUS, 0], 0.1, { voice: "stone", step: 6, force: 0.5 });
  at.out0 = t.seconds;
  for (let k = 1; k <= 7; k++) {
    descend(t, p, k - 1);
    at["in" + k] = t.seconds;
    const y = p.floor(k) + RADIUS, a = p.tip(k), z = p.lane(k - 1), { way, seconds, then } = WAYS[k];
    const on = ([d, dz]: Floor): V3 => [a + p.dir(k) * d, y, z + dz];
    t.roll(way.map(on), { seconds, enter: 7, leave: then ? 9 : 5 });
    if (then) t.roll(then.way.map(on), { seconds: then.seconds, enter: 9, leave: 6 });
    at["out" + k] = t.seconds;
  }
  descend(t, p, 7);
  at.in8 = t.seconds;
  // Round the quay, along the causeway over the water, out onto the plain.
  const y = p.floor(8) + RADIUS, x = p.left[1], z = p.lane(7), [ox, oy, oz] = p.out;
  t.roll([[x - 6, y, z + 0.4], [x - 9, y, z + 3.5], [x - 6, y, z + 7], [x + 8, y, z + 7]], { seconds: 2.8, enter: 7, leave: 9 });
  at.quay = t.seconds;
  t.roll([[x + 30, y - 0.05, z + 7], [x + 60, y - 0.2, z + 7]], { seconds: 3.2, enter: 11, leave: 13 });
  at.plain = t.seconds;
  t.roll([[ox - 40, oy + 0.3, oz], [ox - 14, oy + 0.1, oz], [ox, oy, oz]], { seconds: 5.6, enter: 13, leave: 9 });
  at.end = t.seconds;
  return { t, at };
}

/** The first moment between two marks when the marble does something. */
function moments(p: Plan, t: Track, at: Record<string, number>) {
  const when = (from: string, to: string, test: (v: V3) => boolean) => { for (let i = 0; i < t.points.length; i++) if (t.times[i] >= at[from] && t.times[i] <= at[to] && test(t.points[i])) return t.times[i]; throw new Error(`The marble never gets there: ${from}`); };
  /** Passing a distance from the tip of landing k on the way in. */
  const past = (k: number, d: number) => when("in" + k, "out" + k, ([x]) => (x - p.tip(k)) * p.dir(k) >= d);
  at.pick = t.times[t.points.findIndex(([x]) => x >= 13)];
  at.door = when("in1", "out1", (v) => v[2] < p.lane(0) + 3.6 && (v[0] - p.tip(1)) > 9);
  // Where a question that is stopped has to wait: before the door, before the slots, before the map.
  at.wait1 = when("in1", "out1", (v) => v[2] < p.lane(0) + 5.6 && (v[0] - p.tip(1)) > 9); at.wait2 = past(2, 12.4); at.wait3 = past(3, 12.4);
  for (let i = 0; i < 4; i++) at["slot" + (i + 1)] = past(2, 5 + i * 3.6);
  at.lampA = past(3, 4.2); at.lampB = past(3, 18.6);
  at.bump = past(4, 3.5); at.readA = past(4, 5.5); at.readB = past(4, 18.6);
  at.drawA = past(5, 3); at.drawB = past(5, 17);
  for (let i = 0; i < 4; i++) at["carve" + i] = past(6, 3.4 + i * 4.5);
  for (let i = 0; i < 3; i++) at["weigh" + (i + 1)] = past(7, 5.4 + i * 5.4);
  return at;
}

function build(p: Plan, like?: Way): Way & { notes: ReturnType<Track["done"]>["notes"]; rolls: [number, number][] } {
  const { t, at } = lay(p), done = t.done(), all = t.seconds;
  moments(p, t, at);
  const marks: Record<string, number> = {};
  for (const [k, v] of Object.entries(at)) marks[k] = v / all;
  if (!like) return { ...done, marks };
  // On a phone the well has other measures. Stretch time a little here and there, so every level begins and
  // ends at the same point of the night as on a wide screen: the words are the same page for both.
  const names = ["out0", ...[1, 2, 3, 4, 5, 6, 7].flatMap((k) => ["in" + k, "out" + k]), "in8", "quay", "plain"], a = [0, ...names.map((n) => marks[n]), 1], b = [0, ...names.map((n) => like.marks[n]), 1];
  const warp = (u: number) => { let i = 0; while (i < a.length - 2 && a[i + 1] < u) i++; return b[i] + ((b[i + 1] - b[i]) * (u - a[i])) / (a[i + 1] - a[i]); };
  for (const k of Object.keys(marks)) marks[k] = warp(marks[k]);
  return { ...done, seconds: like.seconds, pace: done.pace.map(warp), notes: done.notes.map((n) => ({ ...n, at: warp(n.at) })), rolls: done.rolls.map(([x, y]) => [warp(x), warp(y)]), marks };
}
const wide = build(PLAN.wide);
export const WAY = { wide, tall: build(PLAN.tall, wide) };
export const MARKS = { wide: WAY.wide.marks, tall: WAY.tall.marks };
