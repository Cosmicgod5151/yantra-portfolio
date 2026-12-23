// Where everything at the broken dial stands, and how the marble moves through it.
// Plain numbers, no three.js, so the words can load first. Zero is the middle of the dial's foot, on the ground.
//
//   bell                    a half disc of windows, one for every test,        pillow
//   awake ................. inside a measuring arch with 24 marks ............ drowsy
//                    the marble rests on a small drum in the middle, like a heart
import type { V3 } from "@/engine/contract";
import { randomFrom } from "@/engine/math";
import { RADIUS, Track } from "@/engine/track";
import { rehearse, type Try } from "./needle";
import data from "../../../public/data/drowsiness.json";

/** The base: how high it is, and its front. */
export const BASE = { h: 2.6, left: -19, right: 17.2, back: -5.4, front: 8.8 };
/** The dial: a half disc inside a stone arch. y is the height of its middle, front the face of its wall. */
export const DIAL = { y: 7.3, inner: 11.5, outer: 14.4, depth: 5, front: 2.5 };
/** The needle turns here, and this is how far it reaches. It never quite lies level: it sags. */
export const NEEDLE = { at: [0, DIAL.y, 3.7] as V3, long: 13.3, sag: -0.035 };
/** Where the marble rests: on its drum, below the needle's pivot, so both can be seen. */
export const REST: V3 = [0, 5, 6.1];
export const DRUM = { at: [REST[0], BASE.h, REST[2]] as V3, r: 1.95, h: REST[1] - RADIUS - BASE.h };
/** Two blocks of stone at the ends of the scale. One says awake and carries the bell, the other says drowsy and carries the pillow. */
export const BLOCK = { h: 2, d: 4.6, z: 4.5, awake: { x: -15.9, w: 5.8 }, drowsy: { x: 11.7, w: 7.4 } };
export const BELL: V3 = [BLOCK.awake.x, BASE.h + BLOCK.h, BLOCK.z];
export const PILLOW = { at: [11.6, BASE.h + BLOCK.h, BLOCK.z] as V3, w: 7, d: 4.3, h: 1.75 };

/** The network's answers on its test, straight from the exported notebook. Both networks it tried gave the same ones. */
export const TESTS = data.models[data.models.length - 1];
export const AWAKE = TESTS.awakeRight + TESTS.awakeCalledDrowsy, DROWSY = TESTS.drowsyRight + TESTS.drowsyCalledAwake;

/** One window for every test, in rows round the middle of the dial. a is an angle: 0 is right, π is left. late: 0 to 1. */
export interface Pane { r: number; a: number; awake: boolean; late: number }
const CLEAR = 1.45;
export const PANES: Pane[] = (() => {
  const rows = 11, r = Array.from({ length: rows }, (_, i) => 4.6 + i * 0.622), all = r.reduce((s, x) => s + x, 0);
  const n = r.map((x) => Math.floor((TESTS.tested * x) / all));
  for (let i = rows - 1, left = TESTS.tested - n.reduce((s, x) => s + x, 0); left > 0; left--, i--) n[i]++;
  const random = randomFrom(51), lit: [number, number][] = [];
  const list = r.flatMap((x, i) => {
    // The lowest windows stay clear of the needle when it lies down.
    const low = Math.asin(CLEAR / x);
    return Array.from({ length: n[i] }, (_, k): Pane => ({ r: x, a: low + ((Math.PI - 2 * low) * k) / (n[i] - 1), awake: false, late: random() }));
  });
  // The file says how many were awake, not in which order they came. So chance decides which windows are lit, a little apart.
  for (let near = 1.5; lit.length < AWAKE; near *= 0.997) {
    const p = list[Math.floor(random() * list.length)], x = Math.cos(p.a) * p.r, y = Math.sin(p.a) * p.r;
    if (p.awake || lit.some(([a, b]) => Math.hypot(a - x, b - y) < near)) continue;
    p.awake = true;
    lit.push([x, y]);
  }
  return list;
})();

/** The way in: down an aqueduct whose last stone sticks out over the dial's left foot. */
export const WAY: V3[] = [[-72, 22, 7.6], [-60, 20.7, 7.6], [-46, 17.2, 7.6], [-33, 14.2, 7.6], [-25, 13, 7.6], [-21.4, 12.8, 7.6], [-17.4, 13.1, 7.6]];
/** The way out, to the right edge of the terrace. */
export const OUT: V3[] = [[21.2, 3.35, 4.9], [27, 3.1, 4.9], [54, 2.9, 4.9]];

/** The marble comes down, wakes the dial, rests while it is asked, wakes the whole house, and leaves on the drowsy side, like everything here. */
export const JOURNEY = (() => {
  const track = new Track(WAY[0]).roll(WAY.slice(1), { seconds: 3.4, enter: 6, leave: 13 });
  const at: Record<string, number> = {}, tries: Try[] = [], beats: number[] = [];
  const mark = (name: string) => { at[name] = track.seconds; };
  /** The marble strikes the drum: the needle has to answer. */
  const strike = (force: number, deep: number, reach = 0, hold = 1.3) => {
    beats.push(track.seconds);
    if (reach) tries.push({ at: track.seconds, reach, hold });
    track.land({ voice: "stone", step: -5, force }, deep);
  };
  track.hop(REST, 2.7);
  mark("lands");
  strike(0.8, 0.42, 1.42, 1.5);
  // Lub, dub. Then it lies still, and so does the needle.
  track.hop(REST, 0.8);
  strike(0.4, 0.2);
  track.hop(REST, 0.16).wait(2.05);
  mark("asks");
  track.wait(5.4);
  mark("asked");
  track.wait(0.5);
  mark("claims");
  track.wait(3);
  mark("claimed");
  track.hop(REST, 5.2);
  mark("wakes");
  strike(0.95, 0.5, 0.62, 0.9);
  track.wait(2);
  mark("counts");
  track.wait(6);
  mark("counted");
  track.hop([14.1, PILLOW.at[1] + 1.25 + RADIUS, 5.2], 7.5);
  mark("lies");
  tries.push({ at: track.seconds, reach: 0.22, hold: 0.22 });
  // It lies down beside the needle for the last words, and only then rolls on.
  track.land({ voice: "wood", step: -5, force: 0.4 }, 0.55).wait(0.5);
  mark("plans");
  track.wait(5);
  mark("planned");
  track.hop(OUT[0], 1.1).land({ voice: "wood", step: 0, force: 0.45 }, 0.2);
  mark("leaves");
  track.roll(OUT.slice(1), { seconds: 3, enter: 9, leave: 11 });
  // The needle's falls make a sound too, always the same one.
  const all = track.seconds, script = rehearse(tries, all);
  for (const { seconds, force } of script.falls) if (force > 0.3) track.contacts.push({ voice: "wood", step: -5, force: 0.2 + 0.3 * force, seconds });
  return { ...track.done(), script, beats, marks: Object.fromEntries(Object.entries(at).map(([k, s]) => [k, s / all])) as Record<string, number> };
})();
/** What the needle does on the way. */
export const SCRIPT = JOURNEY.script;
