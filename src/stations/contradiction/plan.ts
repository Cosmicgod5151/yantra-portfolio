// Where everything at the twin towers stands, and how the marble moves through it.
// Plain numbers, no three.js, so the words can load first. Zero is the ground between the towers.
//
//      pointer          pointer
//      tower one  dish  tower two        what is open in one is solid in the other
//        agree  unrelated  disagree      three cups, each hung so that it can pour
//      ------------ channel ------------>  the one way out
import type { V3 } from "@/engine/contract";
import { RADIUS, Track } from "@/engine/track";
import { ROOF, TOWER_X } from "./view.mjs";

/** What a finding can say, and what two of them make together. */
export type Say = "helps" | "doesnt" | "else";
export type Verdict = "agree" | "unrelated" | "disagree";
export const VERDICTS: Verdict[] = ["agree", "unrelated", "disagree"];
export const verdictOf = ([a, b]: readonly [Say, Say]): Verdict => (a === "else" || b === "else" ? "unrelated" : a === b ? "agree" : "disagree");
/** Before anybody touches them, the two studies clash. That is what the project looks for. */
export const FIRST: [Say, Say] = ["helps", "doesnt"];

export { ROOF, TOWER_X };
/** The block the towers stand on, and the lower step in front of it for the cups. */
export const BASE = { h: 4.2, left: -17.2, right: 17.2, back: -7.2, front: 7.8 };
export const LEDGE = { h: 3.6, left: -8.6, right: 18.6, front: 12.9 };
/** A tower: its wall, the lit room inside, its foot, and the arches. Four of them face us, like the four parts of a finding. */
export const TOWER = { r: 5.9, inner: [4.75, 5.45], foot: BASE.h + 0.7, wall: 9.7, arches: { count: 9, first: -35, half: 13.6, heights: [4.2, 5.8, 7.4, 9] } };
/** The dish between the towers. It hears both answers, then tips. */
export const DISH = { at: [3.1, 8.2, 6.5] as V3, r: 2.1 };
/** Three cups. at is the axle each one hangs from; the marble's middle rests deep under it, and low is how far down the rim is. */
export const CUP = { y: 6.6, z: 10.5, r: 2, deep: 1.05, low: 0.95 };
export const CUPS: Record<Verdict, V3> = { agree: [-4.3, CUP.y, CUP.z], unrelated: [4.9, CUP.y, CUP.z], disagree: [14.1, CUP.y, CUP.z] };
export const restIn = (v: Verdict): V3 => [CUPS[v][0], CUP.y - CUP.deep, CUP.z];
/** The way out runs in front of the cups, to the right edge of the terrace. */
export const OUT = { z: 14.4, from: -8.2, to: 56, y: 4.3, end: 2.7 };
/** How high the marble's middle rolls there. The wall under it is tallest where the names stand. */
export const outAt = (x: number) => OUT.y + ((OUT.end - OUT.y) * (x - OUT.from)) / (OUT.to - OUT.from);
/** The way in: an aqueduct whose last stone sticks out towards the first tower. */
export const WAY: V3[] = [[-72, 25.4, 1.6], [-60, 24.3, 1.6], [-46, 21.4, 1.6], [-40, 19.6, 1.6], [-34, 18.1, 1.6], [-30.6, 17.8, 1.6], [-26.6, 18.1, 1.6]];

const onRoof = (which: 0 | 1): V3 => [which ? TOWER_X : -TOWER_X, ROOF + RADIUS, 1.6];
const onDish: V3 = [DISH.at[0], DISH.at[1] + RADIUS, DISH.at[2]];
/** From the dish into a cup: it rolls off the side that dips, and falls. Used by the marble's own way and after every press. */
export const SORT = { roll: 0.44, fall: 0.86 };
export function intoCup(t: Track, v: Verdict) {
  const to = restIn(v), dx = to[0] - onDish[0], dz = to[2] - onDish[2], far = Math.hypot(dx, dz);
  return t.land({ voice: "brass", step: 4, force: 0.4 }, 0.22)
    .roll([[onDish[0] + (dx / far) * 1.45, onDish[1] - 0.5, onDish[2] + (dz / far) * 1.45]], { seconds: SORT.roll, enter: 0.6, leave: 6 }).leap(to, SORT.fall);
}
export const toDish = (t: Track, seconds: number) => t.leap(onDish, seconds);

/** What each cup sounds like. E flat against D clashes; agreeing comes home to D. */
export const CHORDS: Record<Verdict, { voice: "brass" | "wood"; note: string; force: number }[]> = {
  agree: [{ voice: "brass", note: "D4", force: 0.7 }, { voice: "brass", note: "D5", force: 0.45 }],
  unrelated: [{ voice: "wood", note: "G3", force: 0.6 }, { voice: "wood", note: "C4", force: 0.3 }],
  disagree: [{ voice: "brass", note: "D4", force: 0.65 }, { voice: "brass", note: "Eb4", force: 0.65 }],
};

/** One whole way for every verdict. They take exactly the same time and end at the same point, so a choice only changes the middle. */
function journey(v: Verdict) {
  const t = new Track(WAY[0]).roll(WAY.slice(1), { seconds: 3.2, enter: 6, leave: 13 }), at: Record<string, number> = {};
  const mark = (name: string) => { at[name] = t.seconds; };
  t.leap(onRoof(0), 1.15);
  mark("one");
  t.land({ voice: "stone", step: 0, force: 0.8 }).leap(onRoof(1), 1.25);
  mark("two");
  t.land({ voice: "stone", step: 2, force: 0.75 });
  toDish(t, 1.05);
  mark("dish");
  intoCup(t, v);
  mark("lands");
  const chord = CHORDS[v].map((c) => t.touch(c).contacts.length - 1);
  t.land({ voice: "tick", force: 0.2 }, 0.3).wait(0.6);
  mark("asks");
  t.wait(5.2);
  mark("asked");
  t.wait(0.5);
  // One knock puts the lights out, and four more light the arches again, one part of a finding at a time.
  const rest = restIn(v), knocks: number[] = [];
  mark("parts");
  for (let i = 0; i < 5; i++) {
    t.hop(rest, i ? 1.1 : 1.8);
    knocks.push(t.seconds);
    t.land({ voice: i ? "brass" : "wood", step: i ? i - 1 : -5, force: i ? 0.4 : 0.35 }, 0.24).wait(i ? 0.36 : 0.5);
  }
  t.wait(0.9);
  mark("parted");
  t.wait(0.4);
  mark("pours");
  // The cup turns on its axle. The marble stays at the bottom, is carried back a little, and rolls out over the lip.
  const [x, , z] = CUPS[v], low = rest[1];
  t.roll([[x, low + 0.05, z - 0.32]], { seconds: 0.3, enter: 1.5, leave: 0.4 }).roll([[x, low, z + 1]], { seconds: 0.3, enter: 0.6, leave: 7 });
  mark("poured");
  t.hop([x + 1.4, outAt(x + 1.4), OUT.z], 0.2).touch({ voice: "wood", step: 0, force: 0.5 });
  mark("leaves");
  t.roll([[(x + OUT.to) / 2, outAt((x + OUT.to) / 2), OUT.z], [OUT.to, OUT.end, OUT.z]], { seconds: 5.4, enter: 7, leave: 8 });
  const all = t.seconds, done = t.done();
  return { ...done, knocks, chord: chord.map((i) => done.notes[i]), marks: Object.fromEntries(Object.entries(at).map(([k, s]) => [k, s / all])) as Record<string, number> };
}
export const WAYS = Object.fromEntries(VERDICTS.map((v) => [v, journey(v)])) as Record<Verdict, ReturnType<typeof journey>>;
/** The way it goes when nobody has touched anything. */
export const JOURNEY = WAYS[verdictOf(FIRST)];
