// What the visitor has set, shared by the page and the 3D, and how the machine answers: the pointer swings,
// the cup throws the marble back up on the dish, and the dish tips it into the right cup.
import { clip, touch } from "@/audio";
import type { NoteEvent, V3 } from "@/engine/contract";
import type { Guided } from "@/engine/Marble";
import { clamp, find, lerp, lerp3, smooth } from "@/engine/math";
import { signal } from "@/engine/signal";
import { Track, sink } from "@/engine/track";
import { world } from "@/engine/world";
import { pause } from "@/ui/run";
import { CHORDS, FIRST, JOURNEY, SORT, WAYS, intoCup, restIn, toDish, verdictOf, type Say, type Verdict } from "./plan";

export const SLUG = "contradiction";
const { marks, seconds } = JOURNEY;
export const says = signal<readonly [Say, Say]>(FIRST);
/** The cup that holds the marble while the visitor plays. Nothing while it flies. */
export const holds = signal<Verdict | null>(verdictOf(FIRST));
const ORDER: Say[] = ["helps", "else", "doesnt"];
/** Up, away from the other tower, or down. In radians: 0 points right. */
const angle = (which: number, s: Say) => (which ? [Math.PI / 2, 0, -Math.PI / 2] : [Math.PI / 2, Math.PI, Math.PI * 1.5])[ORDER.indexOf(s)];

/** The two pointers as they swing under the visitor's hand. */
const hands = FIRST.map((s, i) => ({ at: angle(i, s), speed: 0 }));
/** The marble's way after a press, how long ago it began, and the notes still to come. */
let run: { track: Track; clock: number; from: Verdict | null; to: Verdict; dish: number; lands: number; next: number } | null = null;
let clock = -1;

/** Where along this station the marble is: 0 before it, 1 after it. */
export function along() {
  const p = world.place, night = world.night;
  if (!p || !night) return 0;
  if (p.segment.station.slug === SLUG) return p.u;
  const own = night.segments.find((s) => s.station.slug === SLUG);
  return own && world.progress > own.start ? 1 : 0;
}
const at = (t: Track, s: number): V3 => {
  const i = Math.min(find(t.times, s), t.times.length - 2);
  return lerp3(t.points[i], t.points[i + 1], clamp((s - t.times[i]) / (t.times[i + 1] - t.times[i] || 1e-9)));
};

/** Sets what one study found. It is the visitor's marble now, so a night that runs by itself stops here. */
export function say(which: 0 | 1, what: Say) {
  const now = says.value, before = verdictOf(now);
  if (now[which] === what) return;
  pause();
  const next: readonly [Say, Say] = which ? [now[0], what] : [what, now[1]], to = verdictOf(next), u = along();
  // Where it is this moment, before anything changes.
  const here = run ? at(run.track, run.clock) : restIn(before), flying = run !== null && run.clock > 0.3 && run.clock < run.lands;
  says.set(next);
  // The marble's own way sounds like the new verdict too.
  JOURNEY.chord.forEach((n, i) => { const c = CHORDS[to][i]; n.voice = c.voice; n.note = c.note; n.force = c.force; });
  clip("latch", 0.22, 0.9, which ? 0.05 : -0.45);
  if (u > marks.lands && u < marks.pours && !world.still && !world.reduced) {
    const t = new Track(here);
    if (!flying) t.wait(0.26);
    toDish(t, 0.95);
    const dish = t.seconds;
    intoCup(t, to);
    const lands = t.seconds;
    for (const c of CHORDS[to]) t.touch(c);
    t.land({ voice: "tick", force: 0.2 }, 0.3).wait(1.3);
    holds.set(null);
    run = { track: t, clock: 0, from: flying ? null : before, to, dish, lands, next: 0 };
  }
  if (!run) holds.set(to);
  world.stir(0.2);
}

/** Once per frame, before anything is drawn. */
export function live() {
  const dt = Math.min(0.1, Math.max(0, world.clock - clock)), u = along();
  clock = world.clock;
  const goal = says.value.map((s, i) => angle(i, s));
  if (world.still || world.reduced) { hands.forEach((h, i) => { h.at = goal[i]; h.speed = 0; }); run = null; holds.set(verdictOf(says.value)); return; }
  let moving = false;
  for (let left = dt; left > 1e-9; left -= 1 / 240) {
    const h = Math.min(left, 1 / 240);
    hands.forEach((p, i) => { p.speed += ((goal[i] - p.at) * 90 - p.speed * 9) * h; p.at += p.speed * h; });
  }
  hands.forEach((p, i) => { moving ||= Math.abs(p.at - goal[i]) + Math.abs(p.speed) > 1e-3; });
  if (run) {
    run.clock += dt;
    for (const c = run.track.contacts; run.next < c.length && c[run.next].seconds <= run.clock; run.next++) touch({ ...(c[run.next] as Omit<NoteEvent, "at">), pan: -0.3 });
    if (run.clock >= run.lands) holds.set(run.to);
    if (run.clock >= run.track.seconds || u <= marks.lands || u >= marks.pours) { run = null; holds.set(verdictOf(says.value)); }
    moving = true;
  }
  if (moving) world.stir(0.1);
}

/** How far each pointer has turned. The marble's landing on its tower wakes it: until then it points away. */
export function pointerAt(which: 0 | 1, u: number) {
  const t = (u - marks[which ? "two" : "one"]) * seconds, away = angle(which, "else");
  return lerp(away, hands[which].at, t < 0 ? 0 : 1 - Math.exp(-4.2 * t) * Math.cos(9 * t));
}

/** Is arch i of the four that face us lit? */
export const litAt = (i: number, u: number) => { const t = u * seconds, [out, ...on] = JOURNEY.knocks; return world.reduced || t < out || t >= on[i]; };

/** How the dish leans: towards which cup, and how far, 0 to 1. */
export function dishAt(u: number): { to: Verdict; lean: number; sunk: number } {
  const to = verdictOf(says.value), t = run ? run.clock - run.dish : (u - marks.dish) * seconds;
  const lean = t < 0.1 ? 0 : t < 0.17 + SORT.roll ? smooth(0.1, 0.17 + SORT.roll, t) : Math.exp(-3.4 * (t - 0.17 - SORT.roll)) * Math.cos(8 * (t - 0.17 - SORT.roll));
  return { to: run?.to ?? to, lean, sunk: sink(t, 0.22) };
}

/** How far a cup is pushed down, and how far it is turned to pour, in radians. */
export function cupAt(v: Verdict, u: number) {
  const mine = v === verdictOf(says.value), s = u * seconds;
  if (run) {
    // It ducks, then throws.
    const duck = run.from === v ? -0.4 * smooth(0, 0.22, run.clock) * (1 - smooth(0.22, 0.34, run.clock)) + sink(run.clock - 0.3, -0.16) : 0;
    return { sunk: duck + (run.to === v ? sink(run.clock - run.lands, 0.3) : 0), turn: 0 };
  }
  if (!mine) return { sunk: 0, turn: 0 };
  const sunk = JOURNEY.knocks.reduce((y, k) => y + sink(s - k, 0.24), sink(s - marks.lands * seconds, 0.3));
  // It turns its open side to us, holds still while the marble rolls out, and swings back empty.
  const t = s - marks.pours * seconds, full = 1.62, held = 0.95;
  return { sunk, turn: t < held ? full * smooth(0, 0.46, t) : full * Math.exp(-2.6 * (t - held)) * Math.cos(5 * (t - held)) };
}

const pathAt = (v: Verdict, u: number): V3 => {
  const { path, pace } = WAYS[v], i = Math.min(find(pace, u), path.length - 2);
  return lerp3(path[i], path[i + 1], clamp((u - pace[i]) / (pace[i + 1] - pace[i] || 1e-9)));
};
/** Takes the marble from the dish into the chosen cup, and out along the one channel. */
export const guideMarble = (origin: () => V3 | undefined) => (m: Guided, u: number) => {
  const o = origin();
  if (!o || u < marks.dish) return;
  const v = verdictOf(says.value);
  if (!run && v === verdictOf(FIRST)) return;
  const p = run ? at(run.track, run.clock) : pathAt(v, u);
  if (run) p[1] += cupAt(run.from ?? run.to, u).sunk * (run.from && run.clock < 0.26 ? 1 : 0);
  m.at = [o[0] + p[0], o[1] + p[1], o[2] + p[2]];
};
