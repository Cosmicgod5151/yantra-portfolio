// What the visitor has set, shared by the page and the 3D, and how the machine answers: the pointer swings,
// the cup throws the marble back up on the dish, and the dish tips it into the right cup.
import { clip, touch } from "@/audio";
import type { NoteEvent, V3 } from "@/engine/contract";
import type { Guided } from "@/engine/Marble";
import { clamp, find, len3, lerp, lerp3, smooth, sub3 } from "@/engine/math";
import { signal } from "@/engine/signal";
import { Track, sink } from "@/engine/track";
import { world } from "@/engine/world";
import { pause } from "@/ui/run";
import { CHORDS, DISH, FIRST, JOURNEY, SORT, WAYS, intoCup, restIn, toDish, verdictOf, type Say, type Verdict } from "./plan";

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
/**
 * The marble's way after a press. from is the cup that throws it, to the one that catches it, then where it
 * goes after that, if the visitor changed their mind too late. free, 0 to 1: how far it has gone back to its own way.
 */
interface Run { track: Track; clock: number; from: Verdict | null; to: Verdict; then: Verdict | null; dish: number; lands: number; next: number; free: number }
let run: Run | null = null;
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

/** Out of a cup, on to the dish and into the next cup. */
function throwIt(from: Verdict, to: Verdict): Run {
  const track = toDish(new Track(restIn(from)).wait(DUCK), 0.95), dish = track.seconds;
  intoCup(track, to);
  const lands = track.seconds;
  for (const c of CHORDS[to]) track.touch(c);
  track.land({ voice: "tick", force: 0.2 }, 0.3).wait(0.3);
  return { track, clock: 0, from, to, then: null, dish, lands, next: 0, free: 0 };
}
const DUCK = 0.26;
/** Between its landing on the dish and coming to rest in a cup, the marble can't change its mind. */
const settled = (r: Run) => r.clock >= r.lands + 0.24;
const inside = (u: number) => u > marks.lands && u < marks.pours;

/** Sets what one study found. It is the visitor's marble now, so a night that runs by itself stops here. */
export function say(which: 0 | 1, what: Say) {
  const now = says.value, before = verdictOf(now);
  if (now[which] === what) return;
  pause();
  const next: readonly [Say, Say] = which ? [now[0], what] : [what, now[1]], to = verdictOf(next), u = along(), calm = world.still || world.reduced;
  says.set(next);
  // The marble's own way sounds like the new verdict too.
  JOURNEY.chord.forEach((n, i) => { const c = CHORDS[to][i]; n.voice = c.voice; n.note = c.note; n.force = c.force; });
  clip("latch", 0.22, 0.9, which ? 0.05 : -0.45);
  if (!calm && run && inside(u) && !settled(run)) {
    // The way up to the dish is the same for every cup. Once the dish tips, it lands first and is thrown again.
    if (run.from && run.clock < run.dish + 0.1) run = { ...throwIt(run.from, to), clock: run.clock, next: run.next, free: run.free };
    else run.then = to;
    holds.set(null);
  } else if (!calm && inside(u)) {
    const from = run?.to ?? before, away = len3(sub3(pathAt(before, u), restIn(before))) > 0.05;
    run = { ...throwIt(from, to), free: away ? 1 : 0 };
    holds.set(null);
  } else if (!calm && u > marks.dish && u < 1 && to !== before) {
    // Already on its way out: it slides over to the new way.
    const track = new Track(pathAt(before, u)).wait(0.1);
    run = { track, clock: 1, from: null, to, then: null, dish: -9, lands: -9, next: 0, free: 0 };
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
    if (run.then && settled(run)) run = run.then === run.to ? { ...run, then: null } : throwIt(run.to, run.then);
    for (const c = run.track.contacts; run.next < c.length && c[run.next].seconds <= run.clock; run.next++) {
      // A cup it only passes through says nothing about the verdict.
      const n = c[run.next];
      if (run.free < 0.5 && !(run.then && n.note)) touch({ ...(n as Omit<NoteEvent, "at">), pan: -0.3 });
    }
    if (run.clock >= run.lands && !run.then) holds.set(run.to);
    // When it has landed, or the visitor scrolls on, it eases back to where its own way wants it. The further they are, the quicker.
    const over = Math.max(0, marks.lands - u, u - marks.pours) * seconds, home = over > 0 || run.clock >= run.track.seconds;
    run.free = clamp(run.free + (home ? dt / 0.6 * (1 + over) : -dt / 0.22));
    if (u <= 0 || u >= 1 || (home && run.free >= 1)) { run = null; holds.set(verdictOf(says.value)); }
    moving = true;
  }
  if (moving) world.stir(0.1);
}
/** How much of what we see belongs to the marble's own way: all of it, unless a press sent it flying. */
const own = () => (run ? smooth(0, 1, run.free) : 1);

/** How far each pointer has turned. The marble's landing on its tower wakes it: until then it points away. */
export function pointerAt(which: 0 | 1, u: number) {
  const t = (u - marks[which ? "two" : "one"]) * seconds, away = angle(which, "else");
  return lerp(away, hands[which].at, t < 0 ? 0 : 1 - Math.exp(-4.2 * t) * Math.cos(9 * t));
}

/** Is arch i of the four that face us lit? */
export const litAt = (i: number, u: number) => { const t = u * seconds, [out, ...on] = JOURNEY.knocks; return world.reduced || t < out || t >= on[i]; };

/** How the dish leans, as a slope to the right and towards us, and how far it is pushed down. */
export function dishAt(u: number) {
  const out = { x: 0, z: 0, sunk: 0 };
  const add = (to: Verdict, t: number, share: number) => {
    const s = t - 0.17 - SORT.roll, lean = share * (t < 0.1 ? 0 : s < 0 ? smooth(0.1, 0.17 + SORT.roll, t) : Math.exp(-3.4 * s) * Math.cos(8 * s));
    const [x, , z] = restIn(to), dx = x - DISH.at[0], dz = z - DISH.at[2], far = Math.hypot(dx, dz);
    out.x += (lean * dx) / far; out.z += (lean * dz) / far; out.sunk += share * sink(t, 0.22);
  };
  add(verdictOf(says.value), (u - marks.dish) * seconds, own());
  if (run) add(run.to, run.clock - run.dish, 1 - own());
  return out;
}

/** How far a cup is pushed down, and how far it is turned to pour, in radians. */
export function cupAt(v: Verdict, u: number) {
  const s = u * seconds, k = own();
  let sunk = 0, turn = 0;
  if (v === verdictOf(says.value)) {
    sunk = k * JOURNEY.knocks.reduce((y, n) => y + sink(s - n, 0.24), sink(s - marks.lands * seconds, 0.3));
    // It turns its open side to us, holds still while the marble rolls out, and swings back empty.
    const t = s - marks.pours * seconds, full = 1.62, held = 0.95;
    turn = k * (t < held ? full * smooth(0, 0.46, t) : full * Math.exp(-2.6 * (t - held)) * Math.cos(5 * (t - held)));
  }
  if (run) {
    // It ducks, then throws.
    if (run.from === v) sunk += (1 - k) * (duck(run.clock) + sink(run.clock - 0.3, -0.16));
    if (run.to === v) sunk += (1 - k) * sink(run.clock - run.lands, 0.3);
  }
  return { sunk, turn };
}
const duck = (t: number) => -0.4 * smooth(0, 0.18, t) * (1 - smooth(0.18, DUCK, t));

const pathAt = (v: Verdict, u: number): V3 => {
  const { path, pace } = WAYS[v], i = Math.min(find(pace, u), path.length - 2);
  return lerp3(path[i], path[i + 1], clamp((u - pace[i]) / (pace[i + 1] - pace[i] || 1e-9)));
};
/** Takes the marble from the dish into the chosen cup, and out along the one channel. */
export const guideMarble = (origin: () => V3 | undefined) => (m: Guided, u: number) => {
  const o = origin(), v = verdictOf(says.value);
  if (!o || (!run && (u < marks.dish || v === verdictOf(FIRST)))) return;
  let p = u < marks.dish ? sub3(m.at, o) : pathAt(v, u);
  if (run) {
    const flown = at(run.track, run.clock);
    if (run.from) flown[1] += duck(run.clock);
    p = lerp3(flown, p, own());
  }
  m.at = [o[0] + p[0], o[1] + p[1], o[2] + p[2]];
};
