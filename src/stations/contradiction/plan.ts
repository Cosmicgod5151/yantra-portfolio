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
export const BASE = { h: 2.6, left: -17.2, right: 17.2, back: -7.2, front: 7.8 };
export const LEDGE = { h: 1.6, left: -8.6, right: 18.6, front: 12.9 };
/** A tower: its wall, the lit room inside, its foot, and the arches. Four of them face us, like the four parts of a finding. */
export const TOWER = { r: 5.9, inner: 4.75, foot: BASE.h + 0.7, wall: 9.4, arches: { count: 9, first: -35, half: 13.6, heights: [3.9, 5.4, 6.9, 8.4] } };
/** The dish between the towers. It hears both answers, then tips. */
export const DISH = { at: [3.1, 7.2, 6.5] as V3, r: 2.1 };
/** Three cups. at is the axle each one hangs from; the marble's middle rests deep under it. */
export const CUP = { y: 4.5, z: 10.5, r: 2, deep: 1.05, low: 0.55 };
export const CUPS: Record<Verdict, V3> = { agree: [-4.3, CUP.y, CUP.z], unrelated: [4.9, CUP.y, CUP.z], disagree: [14.1, CUP.y, CUP.z] };
export const restIn = (v: Verdict): V3 => [CUPS[v][0], CUP.y - CUP.deep, CUP.z];
/** The way out runs in front of the cups, to the right edge of the terrace. */
export const OUT = { z: 14.4, from: -8.2, to: 56, y: 3.25, end: 2.95 };
/** The way in: an aqueduct whose last stone sticks out towards the first tower. */
export const WAY: V3[] = [[-72, 25, 1.6], [-60, 23.7, 1.6], [-46, 20.4, 1.6], [-33, 17.7, 1.6], [-26, 16.6, 1.6], [-22.6, 16.4, 1.6], [-18.6, 16.7, 1.6]];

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
  t.leap(onRoof(0), 1.05);
  mark("one");
  t.land({ voice: "stone", step: 0, force: 0.8 }).leap(onRoof(1), 1.25);
  mark("two");
  t.land({ voice: "stone", step: 2, force: 0.75 });
  toDish(t, 1.05);
  mark("dish");
  intoCup(t, v);
  mark("lands");
  const [low, high] = CHORDS[v].map((c) => t.touch(c) && t.contacts.length - 1);
  t.land({ voice: "tick", force: 0.2 }, 0.3).wait(0.6);
  mark("asks");
  t.wait(5.2);
  mark("asked");
  t.wait(0.5);
  mark("parts");
  t.wait(5.2);
  mark("parted");
  t.wait(0.4);
  mark("pours");
  // The cup turns on its axle until it can't hold the marble any more.
  const [x, y, z] = CUPS[v], lean = (d: number): V3 => [x, y - Math.cos((d * Math.PI) / 180) * CUP.deep, z + Math.sin((d * Math.PI) / 180) * CUP.deep];
  t.roll([20, 40, 60, 78].map(lean), { seconds: 0.75, enter: 0.5, leave: 4 });
  mark("poured");
  t.hop([x + 1.4, OUT.y, OUT.z], 0.35).touch({ voice: "wood", step: 0, force: 0.5 });
  mark("leaves");
  t.roll([[(x + OUT.to) / 2, (OUT.y + OUT.end) / 2, OUT.z], [OUT.to, OUT.end, OUT.z]], { seconds: 5.4, enter: 7, leave: 8 });
  const all = t.seconds, done = t.done();
  return { ...done, chord: [done.notes[low], done.notes[high]], marks: Object.fromEntries(Object.entries(at).map(([k, s]) => [k, s / all])) as Record<string, number> };
}
export const WAYS = Object.fromEntries(VERDICTS.map((v) => [v, journey(v)])) as Record<Verdict, ReturnType<typeof journey>>;
/** The way it goes when nobody has touched anything. */
export const JOURNEY = WAYS[verdictOf(FIRST)];
