// Where everything at the fork stands, and how the marble moves in it.
// Plain numbers, no three.js, so the words can load first.
//
// The fork is a crescent of stone that rests on its belly and can rock. It faces us squarely, so level
// looks level. Whoever presses "I'm hiring" tips it left, "I need a website" tips it right.
import type { Layout, NoteEvent, V3 } from "@/engine/contract";
import { lerp, smooth } from "@/engine/math";
import { RADIUS, Track } from "@/engine/track";

const DEGREE = Math.PI / 180;
/** The viewpoint of the whole world. The fork is turned by the same angle, to face us. */
export const YAW = 25, PITCH = 17;
const cy = Math.cos(YAW * DEGREE), sy = Math.sin(YAW * DEGREE), cp = Math.cos(PITCH * DEGREE), sp = Math.sin(PITCH * DEGREE);

/** The station's zero is the foot of the fork, on the ground. */
export const FLOOR = 0;

export interface Fork {
  /** The point its belly rests on when it is level: the middle of the plinth's top. */
  at: V3;
  /** Radius of the inside, thickness and depth of the stone, and degrees from the middle to each end. */
  inner: number; thick: number; depth: number; half: number;
}
export const FORK: Record<Layout, Fork> = {
  wide: { at: [0, 4.5, 0], inner: 20, thick: 2.8, depth: 5, half: 50 },
  tall: { at: [0, 4.5, 0], inner: 20, thick: 2.8, depth: 5, half: 50 },
};
/** How far it tips when somebody chooses. */
export const TIP = 15 * DEGREE;

/** The marble's middle when it lies a (radians) along the crescent, and the crescent is tipped by t. Right is positive. */
export function seat({ at, inner, thick }: Fork, a: number, t: number): V3 {
  const out = inner + thick, r = inner - RADIUS, w = a - t, s = out * t + Math.sin(w) * r;
  return [at[0] + s * cy, at[1] + out - Math.cos(w) * r, at[2] - s * sy];
}

/**
 * It keeps the speed it lands with, swings right, left, right, and comes to rest in the middle: it can't decide.
 * The time of one swing is that of the great arc in the opening, so the marble weighs the same here.
 */
export const SWING = 5.4;
export const settle = (s: number) => (s >= SWING ? 0 : -36.9 * DEGREE * Math.cos(1.8 * s + 40.6 * DEGREE) * Math.exp(-0.6 * s) * (1 - smooth(0.7, 1, s / SWING)));
/** The crescent gives a little under the marble's weight and follows it. */
export const lean = (s: number) => 0.2 * settle(Math.max(0, s - 0.3)) * smooth(0, 0.6, s);
/** Off the crescent, k from 0 to 1: back once to take a run, then through and off the end. 0 is the middle, 1 the end. */
export const runUp = (from: number, k: number) => {
  const e = k ** 1.5, q = 1 - e;
  return from * q ** 3 - 1.65 * e * q * q + 1.05 * e * e * q + e ** 3;
};
/** Nobody chose: the stone gives way under the marble and sends it straight up. How far it sinks. */
export const dip = (k: number) => -0.55 * Math.sin(Math.PI * smooth(0.62, 1, k));

/** The last picture: the point the camera looks at and how far away it stands on an ordinary laptop. */
export interface Last { look: V3; distance: number }
/** The sun as it stands at the end, on the last picture: right and up from the fork's foot, its radius, and how far behind. */
export interface Flight extends Last { x: number; y: number; r: number; back: number }

/** A point moved x to the right and y up on screen from p, then pushed back by a share of its distance along the line of sight, so it keeps its place in the last picture. */
function onScreen(p: V3, x: number, y: number, push: number, { look, distance }: Last): V3 {
  const eye: V3 = [look[0] + distance * sy * cp, look[1] + distance * sp, look[2] + distance * cy * cp];
  const at: V3 = [p[0] + x * cy - y * sy * sp, p[1] + y * cp, p[2] - x * sy - y * cy * sp];
  return [0, 1, 2].map((i) => eye[i] + (at[i] - eye[i]) * (1 + push)) as V3;
}

/** Seconds of each part. It rests long enough to read the question and press, when the night runs by itself. */
const TIME = { rest: 5.6, leave: 2.4, rise: 6.4, stay: 3 };

/** How far back it has gone, 0 to 1: up over the rim first, then away behind everything. */
const away = (k: number) => smooth(0.05, 0.55, k);
/**
 * From the crescent into the sky, k from 0 to 1. A short toss, then one long slow rise: it grows faster than it
 * climbs, so its foot stays behind the crescent and its upper edge comes up like the sun's.
 * way is the side it leaves on: -1 left, 0 straight up, 1 right.
 */
export function fly(fork: Fork, from: V3, way: number, sun: Flight, k: number): V3 {
  const x0 = (from[0] - fork.at[0]) * cy - (from[2] - fork.at[2]) * sy, y0 = (from[1] - fork.at[1]) * cp, t = k * TIME.rise;
  const out = x0 + way * 3.2 * (1 - Math.exp(-t / 0.28)), toss = y0 + (4 + 2 * Math.abs(way)) * (1 - Math.exp(-t / 0.45));
  return onScreen(fork.at, lerp(out, sun.x, smooth(0.03, 0.8, k)), lerp(toss, sun.y, smooth(0, 1, k)), sun.back * away(k), sun);
}
/** Its real radius on the way: it must look bigger although it goes further away. */
export const grown = (sun: Flight, k: number) => RADIUS * (sun.r / RADIUS) ** (smooth(0, 1, k) ** 0.65) * (1 + sun.back * away(k));

export const LAST: Record<Layout, Last> = { wide: { look: [30.5, 10, 7], distance: 314 }, tall: { look: [2.6, 6.6, 6], distance: 581 } };

export const WAY: V3[] = [[-68, 24, 7], [-60, 23.3, 7], [-48, 20.4, 7], [-34, 16, 7], [-25, 13.6, 7], [-20, 13.5, 7]];

function journey(fork: Fork, sun: Flight) {
  const track = new Track(WAY[0]).roll(WAY.slice(1), { seconds: 3.4, enter: 4, leave: 10 });
  const carry = (seconds: number, at: (s: number) => V3) => {
    const n = Math.round(seconds * 60), from = track.seconds;
    for (let i = 1; i <= n; i++) { track.seconds = from + (seconds * i) / n; track.points.push(at((seconds * i) / n)); track.times.push(track.seconds); }
  };
  track.hop(seat(fork, settle(0), 0), 2.6).touch({ voice: "brass", step: 0, force: 0.75 });
  const landed = track.seconds, ring = (seconds: number, note: Omit<NoteEvent, "at">) => track.contacts.push({ ...note, seconds });
  carry(SWING, (s) => seat(fork, settle(s), lean(s)));
  const settled = track.seconds;
  track.rolls.push([landed, settled]);
  // A soft note each time it turns back: right, left, right, and still undecided.
  ring(landed + 1.17, { voice: "brass", step: 4, force: 0.36 });
  ring(landed + 2.92, { voice: "brass", step: 2, force: 0.3 });
  ring(landed + 4.5, { voice: "brass", step: 4, force: 0.2 });
  track.wait(TIME.rest);
  const leaves = track.seconds;
  carry(TIME.leave, (s) => { const [x, y, z] = seat(fork, 0, 0); return [x, y + dip(Math.min(1, s / TIME.leave)), z]; });
  track.touch({ voice: "glass", note: "D5", force: 0.4 });
  const free = track.seconds, from = seat(fork, 0, 0);
  carry(TIME.rise, (s) => fly(fork, from, 0, sun, Math.min(1, s / TIME.rise)));
  const up = track.seconds;
  // The last chord, on D: one note for each heap as it comes to rest, and one for the sun.
  ([["bowl", "D3", 0.78], ["bowl", "A3", 0.64], ["brass", "D4", 0.62], ["brass", "F#4", 0.54], ["brass", "A4", 0.5], ["glass", "D5", 0.42]] as const)
    .forEach(([voice, note, force], i) => ring(up - 0.9 + i * 0.24, { voice, note, force }));
  track.wait(TIME.stay);
  const all = track.seconds;
  return { ...track.done(), sun, marks: { landed: landed / all, settled: settled / all, leaves: leaves / all, free: free / all, up: up / all } };
}
export const JOURNEY = {
  wide: journey(FORK.wide, { x: 0, y: 15, r: 12.6, back: 0.35, ...LAST.wide }),
  tall: journey(FORK.tall, { x: 0, y: 14.6, r: 12.2, back: 0.35, ...LAST.tall }),
};
