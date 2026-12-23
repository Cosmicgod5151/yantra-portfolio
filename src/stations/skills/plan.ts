// Where everything at the astrolabe stands, and how the marble moves through it. Plain numbers, no three.js,
// so the words can load first. Zero is the astrolabe's foot, on the ground. Everything that faces us is given
// the way we see it (right, up, towards us) and turned into place by turned().
//
//          a brass astrolabe: a fixed rim, a gap where the marble runs, three rings that turn
//    way in  (the marble drops in at the top left, swings, and rests on the gate at the bottom)
//          the year scale: a curved bank with one tablet for every course, and a gutter along its foot
import type { Layout, V3 } from "@/engine/contract";
import { lerp, smooth } from "@/engine/math";
import { RADIUS, Track } from "@/engine/track";
import { COURSES } from "./courses";
import { HIGH, turned } from "./view.mjs";

const rad = Math.PI / 180, { cos, sin } = Math;
/** The rim, with its two openings in degrees: the way in at the top left, and the gate at the bottom. */
export const RIM = { y: HIGH, inner: 12.4, outer: 14, depth: 2.4, open: [112, 142] as const, gate: [263.5, 276.5] as const };
/** The three rings, from the inside out: languages, AI, engineering. */
export const RINGS = [{ inner: 2.9, outer: 5.1 }, { inner: 5.4, outer: 7.65 }, { inner: 7.95, outer: 10.2 }];
/** The pointer's tip, above the ground. Its shadow reads the year scale. */
export const TIP = 38.6;
/** Where the arms that point at projects are hinged: degrees on the rim. The first arm that is needed is the first here.
    On a phone they keep to the side with room for their names. */
export const ARMS = { wide: [62, 36, 12, -12, -36, 105, 170, 194], tall: [58, 27, -1, -27, -48, 105, 170, 194] };
export const ARM = { at: 13.2, long: 4.5 };

/** The year scale: a bank from inner to outer, and the gutter the marble rolls in. half is the angle from the middle to each end. */
export const SCALE = { inner: 29.6, outer: 35.8, high: 2.1, low: 1.05, gutter: 37.3, half: 46 };
export const slope = Math.atan2(SCALE.high - SCALE.low, SCALE.outer - SCALE.inner);
/** Where a tablet leans on the bank. */
export const TABLET = { r: 33, lean: 30 * rad };
/** Outer radius of the sight, the bright ring on the pointer that holds the chosen mark. */
export const SIGHT = 1.75;
/** The sign that names a year, standing on the upper edge of the bank behind the year's first course: width and height. */
export const SIGN = { wide: [4.1, 3.7], tall: [6.4, 5] } as const;
/** A point on the scale at an angle from straight towards us; right is positive. */
export const onScale = (a: number, r: number, y = 0): V3 => turned(sin(a) * r, y, cos(a) * r);

const TRACK = RIM.inner - RADIUS - 0.04, LANDS = 127;
/** How far the gate goes down with the marble. */
export const DROP = 4.85;
/** The marble's middle in the gap, at an angle around the astrolabe in degrees. High on the left it still rides on the outer ring. */
const inGap = (deg: number): V3 => { const r = lerp(RINGS[2].outer + RADIUS + 0.02, TRACK, smooth(140, 185, deg)); return turned(cos(deg * rad) * r, HIGH + sin(deg * rad) * r, 0); };

export const WAY: V3[] = [[-74, 41, 1], [-62, 40, 1], [-48, 36.4, 1], [-34, 32.4, 1], [-25, 30.6, 1.2], [-20.5, 30.4, 1.6]];
/** From the gate to the left end of the scale, as we see it: right and towards us. */
const OUT_OF_GATE: [number, number][] = [[-0.4, 3.4], [-3.4, 8], [-9.6, 11.6], [-17.4, 14.2], [-24.2, 16.8], [-28.8, 20], [-30, 23.2]];
/** The right edge of the terrace. */
export const EDGE = 66;
/** The notes of the courses, in date order. */
const TUNE = [0, 1, 2, 4, 2, 3, 4, 5, 4, 5, 7, 6, 7];
const G = 34 / 1.4;

export const JOURNEY = (() => {
  const track = new Track(WAY[0]).roll(WAY.slice(1), { seconds: 3, enter: 5, leave: 11 }), at: Record<string, number> = {};
  const mark = (name: string) => { at[name] = track.seconds; };
  const put = (p: V3, seconds: number) => { track.seconds = seconds; track.points.push(p); track.times.push(seconds); };
  track.hop(inGap(LANDS), 1.5);
  mark("lands");
  track.touch({ voice: "brass", step: 0, force: 0.75 });
  // Down the left side, up the right, and back: a ball in a round channel. Rolling on both sides it is braked twice.
  const began = track.seconds, SWING = 5.2, h = 1 / 240;
  let a = (LANDS - 270) * rad, v = 0.7, turn = 1;
  for (let i = 1; i <= SWING / h; i++) {
    v += (-(G / TRACK) * sin(a) - 1.05 * v) * h;
    a += v * h;
    const s = i * h, seen = a * (1 - smooth(0.72, 1, s / SWING));
    if (Math.sign(v) !== turn) { turn = Math.sign(v); if (Math.abs(seen) > 0.06) track.contacts.push({ voice: "brass", step: turn < 0 ? 4 : 2, force: 0.18 + 0.2 * Math.abs(seen), seconds: began + s }); }
    if (i % 4 === 0) put(inGap(270 + seen / rad), began + s);
  }
  track.rolls.push([began, track.seconds]);
  mark("rests");
  track.wait(6);
  mark("asked");
  track.wait(0.5);
  // The gate goes down with the marble on it.
  mark("gate");
  track.touch({ voice: "gate", force: 0.5 });
  const top = track.here, from = track.seconds;
  for (let i = 1; i <= 66; i++) put([top[0], top[1] - DROP * smooth(0, 1, i / 66), top[2]], from + (i / 66) * 1.1);
  mark("down");
  track.touch({ voice: "stone", step: -3, force: 0.5 });
  const y = track.here[1], last = SCALE.half * rad;
  const lane = [...OUT_OF_GATE.map(([x, z], i) => turned(x, y - 0.012 * (i + 1), z)), onScale(-last, SCALE.gutter, y - 0.12)];
  track.roll(lane, { seconds: 3.6, enter: 4, leave: 9 });
  mark("first");
  const start = track.seconds, SWEEP = 7.8;
  track.roll(Array.from({ length: 24 }, (_, i) => onScale(lerp(-last, last, (i + 1) / 24), SCALE.gutter, y - 0.12)), { seconds: SWEEP, enter: 7, leave: 7 });
  mark("last");
  // One note for every course it passes, climbing.
  COURSES.forEach((c, i) => track.contacts.push({ voice: "brass", step: TUNE[i % TUNE.length], force: c.featured ? 0.5 : 0.28, seconds: start + (SWEEP * (c.at + SCALE.half * rad)) / (2 * last) }));
  const away: V3[] = [[37.6, y - 0.14, 7.6], [41.4, y - 0.15, 4], [47.5, y - 0.16, 2.6], [EDGE, y - 0.18, 2.4]];
  track.roll(away, { seconds: 3.2, enter: 9, leave: 7 });
  const all = track.seconds;
  return { ...track.done(), marks: Object.fromEntries(Object.entries(at).map(([k, s]) => [k, s / all])) as Record<string, number>, lane: [[top[0], y, top[2]], ...lane] as V3[], away: [onScale(last, SCALE.gutter, y - 0.12), ...away] };
})();

/** Where along the station the marble passes an angle of the scale. */
export const passes = (a: number) => { const { first, last } = JOURNEY.marks, h = SCALE.half * rad; return lerp(first, last, (a + h) / (2 * h)); };
/** The foot of a year's sign. */
export const signAt = (a: number, layout: Layout): V3 => { const [x, , z] = onScale(a, SCALE.inner + 0.5); return [x, SCALE.high - 0.1, z + (layout === "tall" ? -0.6 : 0)]; };
