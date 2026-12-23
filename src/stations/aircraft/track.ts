// The marble's way: down the aqueduct, onto the landing, over the lip and up the arc. From there its place is
// not ours to choose: after each round of training it stands exactly at that round's real score. Then it is let
// go, swings back and out in front of the arc.
import type { V3 } from "@/engine/contract";
import { clamp, find, lerp, smooth } from "@/engine/math";
import { along } from "@/engine/night";
import { GIVE, RADIUS, Track } from "@/engine/track";
import data from "../../../public/data/aircraft.json";
import { ARC, LANDING, OUT, WAY_IN, angle, onArc } from "./plan.mjs";

const DEG = Math.PI / 180, STEP = 1 / 90, G = 34;
export const ROUNDS = data.rounds;
export const BEST = data.best.round;
/** How far the landing gives way under the marble. */
export const GIVE_WAY = 0.6;

/** Puts the marble where at() says, for some seconds. */
function carry(track: Track, seconds: number, at: (s: number) => V3) {
  const n = Math.max(1, Math.round(seconds / STEP)), from = track.seconds;
  for (let i = 1; i <= n; i++) { track.seconds = from + (seconds * i) / n; track.points.push(at((seconds * i) / n)); track.times.push(track.seconds); }
}

/**
 * The climb: seconds after the first round at which each round's score is reached. A bigger step takes longer,
 * so the marble is never thrown about. It rests at the best round before it goes on.
 */
const REST = 1.5;
const CLIMB = ROUNDS.reduce<number[]>((t, r, i) => [...t, i ? t[i - 1] + 0.1 + Math.abs(r.map50 - ROUNDS[i - 1].map50) * 7.6 + (i === BEST ? REST : 0) : 0], []);
/** A line through a value for every round that never overshoots: it stops for a moment wherever it turns back. */
function through(value: number[]) {
  const n = value.length, d = value.slice(1).map((v, i) => (v - value[i]) / (CLIMB[i + 1] - CLIMB[i]));
  const m = value.map((_, i) => (i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (s: number) => {
    const i = Math.min(find(CLIMB, s), n - 2), h = CLIMB[i + 1] - CLIMB[i], t = clamp((s - CLIMB[i]) / h), u = 1 - t;
    return value[i] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + value[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}
const score = through(ROUNDS.map((r) => r.map50));

function journey() {
  const track = new Track(WAY_IN[0]).touch({ voice: "wood", step: -3, force: 0.35 }).roll(WAY_IN.slice(1), { seconds: 3.4, enter: 6, leave: 8 });
  track.leap([LANDING.left + 2.6, LANDING.top + RADIUS, 0], 1.25 - GIVE).land({ voice: "stone", step: 0, force: 0.8 }, GIVE_WAY);
  const landed = track.seconds - GIVE;
  // Along the flat top, round the lip and down to where the first round stands.
  const seat = (a: number, z = 0) => onArc(a, RADIUS, z), start = angle(ROUNDS[0].map50);
  const lip = Array.from({ length: 5 }, (_, i): V3 => { const a = (-ARC.from * DEG * i) / 4; return [LANDING.right + Math.sin(a) * RADIUS, LANDING.top + Math.cos(a) * RADIUS, 0]; });
  track.roll([...lip, ...[0.25, 0.5, 0.75, 1].map((k) => seat(lerp(ARC.from, start, k)))], { enter: 3, leave: 1.6, pull: 1 / 9 });
  const first = track.seconds;
  carry(track, CLIMB[CLIMB.length - 1], (s) => seat(angle(score(s))));
  // A note whenever it gets past another ten in a hundred for the first time. The scale never comes home: that note is the target's.
  for (let s = 0, k = 2; s < CLIMB[CLIMB.length - 1]; s += STEP) if (score(s) > k / 10) { track.contacts.push({ voice: "brass", step: k - 2, force: 0.34, seconds: first + s }); k++; }
  const last = track.seconds;
  track.wait(0.5);
  const free = track.seconds;
  // Let go: it swings like any ball in a bowl, down, up the other side and back. Then it rolls off the front edge.
  let a = angle(ROUNDS[ROUNDS.length - 1].map50) * DEG, v = 0;
  const far = ARC.inner - RADIUS, pull = G / 1.4 / far, edge = ARC.depth / 2 + 1.1, side = 7 * DEG;
  while (!(v > 0 && a > side)) {
    for (let k = 0; k < 4; k++) { v -= (pull * Math.sin(a) + 0.16 * v) * (STEP / 4); a += v * (STEP / 4); }
    track.seconds += STEP;
    track.points.push(seat(a / DEG, v > 0 ? edge * smooth(-24 * DEG, side * 1.6, a) / smooth(-24, 11.2, 7) : 0));
    track.times.push(track.seconds);
  }
  track.rolls.push([landed + GIVE, track.seconds]);
  const off = track.seconds;
  track.hop([OUT.from + 1, OUT.y + 0.2, OUT.z], 0.5);
  const caught = track.seconds;
  track.land({ voice: "wood", step: 0, force: 0.6 }, 0.25).hop([OUT.from + 4.6, OUT.y + 0.1, OUT.z], 0.7).touch({ voice: "wood", step: 2, force: 0.3 });
  track.roll([[OUT.from + 8, OUT.y, OUT.z], [OUT.to - 12, OUT.y - 0.15, OUT.z], [OUT.to, OUT.y - 0.3, OUT.z]], { enter: 8.5, leave: 5 });
  const all = track.seconds;
  return { ...track.done(), marks: { landed: landed / all, lip: (first - 0.9) / all, first: first / all, last: last / all, free: free / all, off: off / all, caught: caught / all } };
}

export const JOURNEY = journey();
const { marks, seconds } = JOURNEY;
/** Where along the station (0 to 1) each round stands. */
export const ROUND_AT = CLIMB.map((s) => marks.first + s / seconds);
/** Which round it is at a point of the station: 1 to 50, with everything in between. */
export function roundAt(u: number) {
  const s = (u - marks.first) * seconds, i = Math.min(find(CLIMB, s), CLIMB.length - 2), rest = i === BEST - 1 ? REST : 0;
  return 1 + i + clamp((s - CLIMB[i] - rest) / (CLIMB[i + 1] - CLIMB[i] - rest));
}
/** Where the blade of light stands: right above the marble. */
export const bladeAt = (u: number) => along(JOURNEY.path, JOURNEY.pace, u)[0];

/** Out of the fifty damaged places, how many it finds in each round, and how many false alarms come with them. */
export const PLACES = 50;
export const COUNTS = ROUNDS.map(({ recall, precision }) => ({ found: Math.round(recall * PLACES), wrong: Math.round((recall * PLACES * (1 - precision)) / precision) }));
/** The same at a point of the station. Whole numbers whenever the marble stands at a round. */
export function countsAt(u: number) {
  const r = roundAt(u) - 1, i = Math.min(Math.floor(r), COUNTS.length - 2), t = smooth(0, 1, r - i);
  return { found: lerp(COUNTS[i].found, COUNTS[i + 1].found, t), wrong: lerp(COUNTS[i].wrong, COUNTS[i + 1].wrong, t) };
}
/** The best score so far: the peg that the marble pushes along stays there. */
export function bestAt(u: number) {
  const s = (u - marks.first) * seconds;
  if (s <= 0) return Math.max(0, (bladeAngle(u) - ARC.from) / (ARC.to - ARC.from));
  const i = find(CLIMB, s);
  return Math.max(...ROUNDS.slice(0, i + 1).map((r) => r.map50), score(clamp(s, 0, CLIMB[CLIMB.length - 1])));
}
const bladeAngle = (u: number) => Math.min(angle(ROUNDS[0].map50), Math.asin((bladeAt(u) - ARC.x) / (ARC.inner - RADIUS)) / DEG || ARC.from);
