// Where everything at the great sundial stands, and how the marble moves through it. Plain numbers, no three.js,
// so the words can load first. The dial is built for the place we see it from: its keys run from our left, round
// the front, to our right.
//
//   the picture house, with the screen                 (behind)
//   the gnomon: a stair that ends in a point           (in the middle of the dial)
//   24 keys round the front edge                       (the marble presses them, one for every film frame)
import type { V3 } from "@/engine/contract";
import { clamp, find, lerp, smooth } from "@/engine/math";
import { RADIUS, Track } from "@/engine/track";
import { FLOOR, OUT, WAY_IN, X } from "@/instruments/plans";
import film from "../../../public/stations/arteniq/frames.json";

export { FLOOR, OUT, X };
export const FILM = film.frames, KEYS = FILM.length;
export const YAW = 25, PITCH = 17;
const DEG = Math.PI / 180, sy = Math.sin(YAW * DEG), cy = Math.cos(YAW * DEG);

/** The dial: its face, the ring of keys, and its outer edge. */
export const DIAL = { y: FLOOR + 3.4, face: 10.9, inner: 11.3, outer: 15.1, edge: 15.7 };
/** Where the marble rolls on the keys, and how far a key gives way under it. */
export const TREAD = 13.3, PRESS = 0.26;
/** The gnomon: how far its stair runs to the left, how high its point is above the dial. */
export const GNOMON = { long: 9.2, high: 7.4, thick: 1.7 };
/** The first and the last key, in degrees: 0 is our left, 90 the front, 180 our right. */
const FROM = 7, TO = 173;
/** The angle of a key. In between there is a place too. */
export const angleOf = (key: number) => lerp(FROM, TO, key / (KEYS - 1));
/** A direction on the dial, as we see it: 0 is left, 90 towards us, 180 right. */
export const toward = (deg: number): [x: number, z: number] => { const l = -Math.cos(deg * DEG), f = Math.sin(deg * DEG); return [l * cy + f * sy, -l * sy + f * cy]; };
export const onDial = (deg: number, r: number, y: number): V3 => { const [x, z] = toward(deg); return [X + x * r, y, z * r]; };

/** The picture house and its screen. The screen has the shape of the captured pages. */
export const SCREEN = { w: 28, h: 28 * (film.size[1] / film.size[0]), y: FLOOR + 7.2 };
export const HOUSE = { x: X - 6.6, front: -15.6, deep: 3.2, w: 30.8, h: 7.2 + SCREEN.h + 1.4 };

/** The sign tower beside the house, as old cinemas have one. */
export const TOWER = { w: 4.4, h: HOUSE.h + 1.3, x: HOUSE.x - HOUSE.w / 2 - 2.2 };

/** How far the roll has come: slow to start, slow to stop, even in between. */
const EASE = 0.12, even = (t: number) => { const v = 1 / (1 - EASE); return t < EASE ? (v * t * t) / (2 * EASE) : t > 1 - EASE ? 1 - (v * (1 - t) ** 2) / (2 * EASE) : v * (t - EASE / 2); };

export const ROLL = 9;
export const JOURNEY = (() => {
  const at: Record<string, number> = {}, seat = (key: number, down = PRESS) => onDial(angleOf(key), TREAD, DIAL.y + RADIUS - down);
  const track = new Track(WAY_IN[0]), mark = (name: string) => { at[name] = track.seconds; };
  track.touch({ voice: "wood", step: -3, force: 0.35 }).roll(WAY_IN.slice(1), { seconds: 2.8, enter: 7, leave: 9 });
  track.hop(seat(0), 2.2);
  mark("lands");
  track.land({ voice: "brass", step: 0, force: 0.7 }, 0.4).wait(0.75);
  mark("tells");
  track.wait(3.4);
  mark("told");
  track.wait(0.35);
  mark("first");
  const from = track.seconds, n = Math.round(ROLL * 90);
  for (let i = 1; i <= n; i++) { track.seconds = from + (ROLL * i) / n; track.points.push(seat(even(i / n) * (KEYS - 1))); track.times.push(track.seconds); }
  track.rolls.push([from, track.seconds]);
  // Every key ticks under the marble. Every sixth one rings.
  for (let k = 1; k < KEYS; k++) track.contacts.push({ ...(k % 6 && k < KEYS - 1 ? { voice: "tick" as const, force: 0.3 } : { voice: "brass" as const, step: [0, 1, 2, 4, 5][Math.ceil(k / 6)], force: 0.42 }), seconds: from + timeOf(k) });
  mark("last");
  track.wait(0.5);
  mark("made");
  track.wait(3.6);
  mark("done");
  track.hop([X + 27, OUT.y + 0.15, 0], 2.6);
  mark("caught");
  track.land({ voice: "wood", step: 0, force: 0.55 }, 0.2).roll([[X + 32, OUT.y - 0.1, 0], [OUT.to, OUT.y - 0.3, 0]], { seconds: 1.6, enter: 8, leave: 6 });
  const all = track.seconds;
  return { ...track.done(), marks: Object.fromEntries(Object.entries(at).map(([k, s]) => [k, s / all])) as Record<string, number> };
})();
/** Seconds after the first key at which the marble stands on a key. */
function timeOf(key: number) {
  let a = 0, b = 1;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (even(m) * (KEYS - 1) < key) a = m; else b = m; }
  return ((a + b) / 2) * ROLL;
}
const { marks, seconds } = JOURNEY;
/** Where along the station (0 to 1) the marble stands on each key. */
export const KEY_AT = FILM.map((_, k) => marks.first + timeOf(k) / seconds);
/** Which key the marble is on, from 0, with everything in between. */
export function keyAt(u: number) {
  const i = Math.min(find(KEY_AT, u), KEYS - 2);
  return i + clamp((u - KEY_AT[i]) / (KEY_AT[i + 1] - KEY_AT[i]));
}
export const frameAt = (u: number) => Math.round(keyAt(u));
/** How far a key is down. The keys beside it give way a little as the marble comes and goes. */
export const pressed = (key: number, u: number) => u < marks.lands || u > marks.done ? 0 : PRESS * smooth(1.05, 0.45, Math.abs(keyAt(u) - key));
