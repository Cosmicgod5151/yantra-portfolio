import Intro from "@content/stations/aircraft/intro.mdx";
import Lesson from "@content/stations/aircraft/lesson.mdx";
import About from "@content/stations/aircraft/rounds.mdx";
import type { V3 } from "@/engine/contract";
import { spans } from "@/engine/night";
import { stations } from "@/stations/generated/data";
import { Beat, Gap } from "@/ui/Beat";
import { Fact } from "@/ui/Fact";
import { Pin } from "@/ui/Pin";
import data from "../../../public/data/aircraft.json";
import { FLOOR, HEAPS, angle, onArc } from "./plan.mjs";
import { Rounds } from "./Rounds";
import { BEATS } from "./station";
import "./words.css";

const on = (score: number, inside: number, right = 0): V3 => { const [x, y, z] = onArc(angle(score), inside); return [x + right, y, z]; };
/** In front of a heap's foot. */
const foot = ({ x, z, r }: typeof HEAPS.cracks): V3 => [x, FLOOR, z + r + 1];
const TARGET = { wide: on(data.targets.map50, 6.3, 4.2), tall: on(data.targets.map50, 6.3, 2.6) }, BEST = { wide: on(data.best.map50, 3.4, -0.6), tall: on(data.best.map50, 3.4, -3) }, BIGGER = on(data.biggerModel.best.map50, 2.4), CRACKS = foot(HEAPS.cracks), SCRATCHES = foot(HEAPS.scratches);
const PLAY: [number, number] = [BEATS.intro[0], 0.97], AFTER: [number, number] = [BEATS.lesson[0] - 0.02, 0.97];

export default function Words() {
  const { start, end } = spans(stations).find((s) => s.slug === "aircraft")!;
  return (
    <>
      <Gap hold={0.5} />
      <Beat from={BEATS.intro[0]} to={BEATS.intro[1]} hold={0.9} className="aircraft">
        <div className="aircraft-words intro" data-quiet><Intro /></div>
      </Beat>
      <Beat from={BEATS.rounds[0]} to={BEATS.rounds[1]} hold={2.6} className="aircraft">
        <div className="aircraft-words" data-quiet><Rounds start={start} end={end} /><div className="about"><About /></div></div>
      </Beat>
      <Gap hold={0.7} />
      <Beat from={BEATS.lesson[0]} to={BEATS.lesson[1]} hold={0.9} className="aircraft">
        <div className="aircraft-words lesson" data-quiet><Lesson /></div>
      </Beat>
      <Pin station="aircraft" at={TARGET} during={PLAY} align="bottom" className="mark">My target<br /><Fact id="aircraft.target.map50" /></Pin>
      <Pin station="aircraft" at={BEST} during={AFTER} align="bottom" className="mark">Best round<br /><Fact id="aircraft.map50" /></Pin>
      <Pin station="aircraft" at={BIGGER} during={AFTER} align="bottom" className="mark">Bigger model<br /><Fact id="aircraft.biggerModel.map50" /></Pin>
      <Pin station="aircraft" at={CRACKS} during={AFTER} align="top" className="mark"><Fact id="aircraft.examples.crack" /> cracks</Pin>
      <Pin station="aircraft" at={SCRATCHES} during={AFTER} align="top" className="mark"><Fact id="aircraft.examples.scratch" /> scratches</Pin>
    </>
  );
}
