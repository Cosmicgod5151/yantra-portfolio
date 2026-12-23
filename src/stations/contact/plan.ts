// Where everything at the fork stands, and how the marble moves in it.
// Plain numbers, no three.js, so the words can load first.
//
// The fork is a crescent of stone that rests on its belly and can rock. It faces us squarely, so level
// looks level. Whoever presses "I'm hiring" tips it left, "I need a website" tips it right.
import type { Layout, NoteEvent, V3 } from "@/engine/contract";
import { smooth } from "@/engine/math";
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

/** It swings left and right a few times and comes to rest in the middle: it can't decide. */
export const SWING = 4.4;
export const settle = (s: number) => (s >= SWING ? 0 : -31.6 * DEGREE * Math.cos(2.6 * s + 27.5 * DEGREE) * Math.exp(-0.55 * s) * (1 - smooth(0.72, 1, s / SWING)));
/** The crescent gives a little under the marble's weight and follows it. */
export const lean = (s: number) => 0.2 * settle(Math.max(0, s - 0.22)) * smooth(0, 0.5, s);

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

const ease = (k: number) => 1 - (1 - k) ** 2.4, far = (e: number) => smooth(0.06, 0.8, e);
/** From the crescent into the sky, k from 0 to 1. d is the direction it leaves in, on screen. */
export function fly(fork: Fork, from: V3, d: [number, number], sun: Flight, k: number): V3 {
  const x0 = (from[0] - fork.at[0]) * cy - (from[2] - fork.at[2]) * sy, y0 = (from[1] - fork.at[1]) * cp;
  const e = ease(k), q = 1 - e, push = 15;
  const bend = (a: number, b: number, c: number, z: number) => a * q ** 3 + 3 * b * e * q * q + 3 * c * e * e * q + z * e ** 3;
  return onScreen(fork.at, bend(x0, x0 + d[0] * push, sun.x, sun.x), bend(y0, y0 + d[1] * push, sun.y - 4, sun.y), sun.back * far(e), sun);
}
/** Its real radius on the way: it must look bigger although it goes further away. */
export const grown = (sun: Flight, k: number) => RADIUS * (sun.r / RADIUS) ** smooth(0.02, 1, ease(k)) * (1 + sun.back * far(ease(k)));

export const LAST: Record<Layout, Last> = { wide: { look: [30.5, 10, 7], distance: 314 }, tall: { look: [2.6, 6.6, 6], distance: 581 } };

/** Seconds of each part. It rests long enough to read the question and press, when the night runs by itself. */
const TIME = { rest: 6.5, leave: 1.3, rise: 6.2, stay: 3 };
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
  ring(landed + 1.03, { voice: "brass", step: 4, force: 0.36 });
  ring(landed + 2.24, { voice: "brass", step: 2, force: 0.3 });
  ring(landed + 3.42, { voice: "brass", step: 4, force: 0.22 });
  track.wait(TIME.rest);
  const leaves = track.seconds;
  track.wait(TIME.leave);
  track.touch({ voice: "glass", note: "D5", force: 0.4 });
  const free = track.seconds, from = seat(fork, 0, 0);
  carry(TIME.rise, (s) => fly(fork, from, [0, 1], sun, s / TIME.rise));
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
