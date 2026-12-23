"use client";
// Names on the stones, the ends of the scale and the heaps. "Best so far" goes with the peg that the marble pushes.
import { useEffect } from "react";
import type { V3 } from "@/engine/contract";
import { world } from "@/engine/world";
import { Fact } from "@/ui/Fact";
import { Pin } from "@/ui/Pin";
import data from "../../../public/data/aircraft.json";
import { ARC, FLOOR, HEAPS, LANDING, angle, onArc, pegAt } from "./plan.mjs";
import { BEATS } from "./station";
import { JOURNEY, bestAt } from "./track";

const { marks } = JOURNEY, front = ARC.depth / 2;
const on = (score: number, inside: number, right = 0): V3 => { const [x, y, z] = onArc(angle(score), inside); return [x + right, y, z]; };
/** Under the arc, where the peg's needle points. */
const under = (score: number): V3 => onArc(pegAt(score), -5, front) as V3;
/** In front of a heap's foot. */
const foot = ({ x, z, r }: typeof HEAPS.cracks): V3 => [x, FLOOR, z + r + 1];
const TARGET = { wide: on(data.targets.map50, 6.3, 4.2), tall: on(data.targets.map50, 6.3, 2.6) }, BIGGER = on(data.biggerModel.best.map50, 3.4), CRACKS = foot(HEAPS.cracks), SCRATCHES = foot(HEAPS.scratches), BEST = under(data.best.map50);
/** The scale begins at the house and ends at the horn. */
const ZERO: V3 = [LANDING.right - 0.8, LANDING.top - 1.7, LANDING.depth / 2], ALL: V3 = [on(1, 0)[0] + 1.6, on(1, 0)[1] + 2.4, 0];
const PLAY: [number, number] = [marks.landed, 0.97], ROLL: [number, number] = [marks.first, marks.free], REST: [number, number] = [marks.free, 0.97], AFTER: [number, number] = [BEATS.lesson[0] - 0.02, 0.97];
/** Moved in place, so the label follows the peg without drawing the page again. */
const PEG: V3 = [...under(0)];

export function Labels() {
  useEffect(() => {
    const move = () => { const p = world.place; if (p?.segment.station.slug === "aircraft") under(bestAt(p.u)).forEach((v, i) => { PEG[i] = v; }); };
    move();
    return world.listen(move);
  }, []);
  return (
    <>
      <Pin station="aircraft" at={ZERO} during={PLAY} className="mark limit zero" data-real="public/data/aircraft.json">0</Pin>
      <Pin station="aircraft" at={ALL} during={PLAY} align="bottom" className="mark limit all" data-real="public/data/aircraft.json">100%</Pin>
      <Pin station="aircraft" at={TARGET} during={PLAY} align="bottom" className="mark">My target<br /><Fact id="aircraft.target.map50" /></Pin>
      <Pin station="aircraft" at={BIGGER} during={PLAY} align="bottom" className="mark">Bigger model<br /><Fact id="aircraft.biggerModel.map50" /></Pin>
      <Pin station="aircraft" at={PEG} during={ROLL} className="mark plaque">Best so far</Pin>
      <Pin station="aircraft" at={BEST} during={REST} className="mark plaque">Best round<br /><Fact id="aircraft.map50" /></Pin>
      <Pin station="aircraft" at={CRACKS} during={AFTER} align="top" className="mark"><Fact id="aircraft.examples.crack" /> cracks</Pin>
      <Pin station="aircraft" at={SCRATCHES} during={AFTER} align="top" className="mark"><Fact id="aircraft.examples.scratch" /> scratches</Pin>
    </>
  );
}
