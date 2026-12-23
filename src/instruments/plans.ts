// Five ready-made instruments for new projects. This half is plain data: the marble's track, its notes
// and the camera, for a project's station.ts. The other half, instruments.tsx, draws them.
//
//   well    a pipeline: one landing per stage, and the marble hops from stage to stage
//   towers  a comparison: two round towers, open where the other is solid
//   arc     a detector or scanner: the marble swings through a measuring half ring
//   dial    a website or a video: the marble runs once round a great sundial
//   bowl    a dataset: the marble spirals down a bowl and out through its foot
import type { CameraKey, Station, V3 } from "@/engine/contract";
import { DEPTH, GIVE, RADIUS, Track } from "@/engine/track";

export type Instrument = "well" | "towers" | "arc" | "dial" | "bowl";
/** Height of the station's floor, below the point where the marble comes in. */
export const FLOOR = -20;
/** Every instrument stands around this point, on the floor. */
export const X = 78;
const R = RADIUS;

/** The way in: the marble comes down an aqueduct. */
export const WAY_IN: V3[] = [[0, 0, 0], [16, -2.2, 0], [32, -6.4, 0], [48, -10, 0]];
const arrive = () => new Track(WAY_IN[0]).touch({ voice: "wood", step: -3, force: 0.35 }).roll(WAY_IN.slice(1), { seconds: 2.8, enter: 7, leave: 8 });
/** The way out: along a low wall to the right edge of the terrace. An arc drops the marble close by, so its wall starts earlier. */
export const OUT = { to: X + 40, y: FLOOR + 3 };
export const outFrom = (kind: Instrument) => (kind === "arc" ? X + 16.5 : X + 26);
const leave = (t: Track, from = X + 26, height = 1.6) => t.hop([from + 0.6, OUT.y + 0.15, 0], height).land({ voice: "wood", step: 0, force: 0.55 }, 0.2).roll([[from + 6, OUT.y - 0.1, 0], [OUT.to, OUT.y - 0.3, 0]], { seconds: 1.6, enter: 8, leave: 6 });

const see = (look: V3, fit: [number, number], tall: [number, number], horizon = 0.58) => {
  const key = (at: number, k = 1): CameraKey => ({ at, look, yaw: 25, pitch: 17, fit: [fit[0] * k, fit[1] * k], words: "left", horizon });
  const high = (at: number, k = 1): CameraKey => ({ at, look, yaw: 25, pitch: 17, fit: [tall[0] * k, tall[1] * k], horizon: horizon - 0.24 });
  return { camera: [key(0.16, 1.05), key(0.5), key(0.86, 1.04)], tall: { camera: [high(0.16, 1.05), high(0.5), high(0.86, 1.04)] } };
};
type Plan = Pick<Station, "path" | "pace" | "notes" | "rolls" | "seconds" | "camera" | "tall" | "room">;

export const ARC = { y: FLOOR + 13.5, r: 12.6, thick: 3 };
function arc(): Plan {
  // It lands on the near horn, tips over the lip, swings freely and tips over the far horn.
  const lip = ARC.r - ARC.thick, at = (middle: number, far: number, d: number): V3 => { const a = (d * Math.PI) / 180; return [middle + Math.cos(a) * far, ARC.y + Math.sin(a) * far, 0]; };
  const over: V3[] = [...[90, 60, 30].map((d) => at(X - lip, R, d)), ...Array.from({ length: 13 }, (_, i) => at(X, lip - R, 180 + i * 15)), ...[150, 120, 90].map((d) => at(X + lip, R, d)), [X + ARC.r, ARC.y + R, 0]];
  const t = arrive().leap([X - lip - 0.9, ARC.y + R, 0], 1.5 - GIVE).land({ voice: "brass", step: 0, force: 0.7 }, 0.3).roll(over, { enter: 5, leave: 5, pull: 1 / 1.4 });
  return { ...leave(t, outFrom("arc"), 0).done(), room: "open", ...see([X + 2, FLOOR + 9, 0], [44, 30], [36, 32]) };
}

export const DIAL = { y: FLOOR + 5, r: 13 };
function dial(): Plan {
  const rim = (d: number): V3 => { const a = (d * Math.PI) / 180; return [X + Math.cos(a) * (DIAL.r - 1.6), DIAL.y + R, -Math.sin(a) * (DIAL.r - 1.6)]; };
  const t = arrive().hop(rim(180), 1.6).touch({ voice: "brass", step: 0, force: 0.7 });
  // Once round the front, over all the marks, and a note at every sixth.
  const turn = Array.from({ length: 13 }, (_, i) => rim(180 + i * 30)), began = t.seconds;
  t.roll(turn.slice(1), { seconds: 4.6, enter: 9, leave: 7 });
  for (let i = 1; i < 4; i++) t.contacts.push({ voice: "brass", step: i * 2 - 1, force: 0.45, seconds: began + (4.6 * i) / 4 });
  t.hop([X + 6, DIAL.y + R, 0], 2.4).touch({ voice: "brass", step: 4, force: 0.5 });
  return { ...leave(t).done(), room: "open", ...see([X + 2, FLOOR + 7, 0], [42, 28], [35, 32]) };
}

export const TOWERS = { r: 6.4, h: 15, gap: 5 };
function towers(): Plan {
  const { r, h, gap } = TOWERS, a = X - gap / 2 - r, b = X + gap / 2 + r, top = FLOOR + h + R;
  const t = arrive().hop([a, top, 0], 3).land({ voice: "stone", step: 0, force: 0.8 }).hop([b, top, 0], 3.4).land({ voice: "stone", step: 2, force: 0.75 }).hop([X + 20, FLOOR + 6 + R, 0], 1.6).land({ voice: "stone", step: 4, force: 0.6 }, DEPTH / 2);
  return { ...leave(t).done(), room: "tower", ...see([X + 3, FLOOR + 9.5, 0], [44, 30], [36, 34]) };
}

export const BOWL = { y: FLOOR + 14, r: 13 };
function bowl(): Plan {
  const { y, r } = BOWL, turns = 2.6, n = 64, t = arrive().hop([X - r + R + 0.4, y - 1.2, 0], 1.8).touch({ voice: "brass", step: 0, force: 0.7 });
  const spiral = Array.from({ length: n }, (_, i): V3 => { const f = (i + 1) / n, q = (r - R) * (1 - f * 0.93), a = Math.PI + f * turns * 2 * Math.PI, deep = Math.sqrt(Math.max(0, (r - R) ** 2 - q * q)); return [X + Math.cos(a) * q, y - deep, -Math.sin(a) * q]; });
  const began = t.seconds;
  t.roll(spiral, { seconds: 6, enter: 9, leave: 12, pull: 1 / 6 });
  [0.2, 0.42, 0.61, 0.78, 0.92].forEach((f, i) => t.contacts.push({ voice: "brass", step: 4 - i, force: 0.35 + i * 0.05, seconds: began + 6 * f }));
  // Out through a gate in the foot.
  t.hop([X + 4, FLOOR + R + 0.4, 0], 0.4).touch({ voice: "stone", step: -3, force: 0.6 }).roll([[X + 14, FLOOR + R + 0.5, 0], [X + 24, FLOOR + 2.4, 0]], { seconds: 1.4, enter: 8, leave: 6 });
  return { ...leave(t).done(), room: "hall", ...see([X + 2, FLOOR + 8, 0], [44, 30], [36, 34]) };
}

/** Where each stage's landing stands: its left end, its top and its width. */
export const landings = (stages: number) => Array.from({ length: stages }, (_, i) => { const w = Math.min(11, 44 / stages); return { x: X - 22 + i * (44 / stages), top: FLOOR + 3 + ((stages - 1 - i) * 12) / Math.max(1, stages - 1), w }; });
function well(stages: number): Plan {
  const t = arrive();
  landings(stages).forEach((l, i) => t.hop([l.x + l.w / 2, l.top + R, 0], 1.7).land({ voice: "stone", step: [0, 2, 4, 3, 1, 0, -2][i % 7], force: 0.75 }));
  return { ...leave(t).done(), room: "well", ...see([X + 2, FLOOR + 8, 0], [50, 30], [42, 34]) };
}

/** With a shape in the sky the camera steps back and looks higher, so both fit. */
const higher = (keys: CameraKey[], fit: [number, number], up: number) => keys.map((k) => ({ ...k, look: [k.look[0], k.look[1] + up, k.look[2]] as V3, fit }));
/** The track, notes and camera of an instrument, to spread into a station. */
export function plan(kind: Instrument, { stages = 4, shape = false } = {}): Plan {
  const p = kind === "well" ? well(stages) : { arc, dial, towers, bowl }[kind]();
  return shape ? { ...p, camera: higher(p.camera, [50, 42], 7), tall: { ...p.tall, camera: higher(p.tall!.camera!, [38, 44], 8) } } : p;
}
