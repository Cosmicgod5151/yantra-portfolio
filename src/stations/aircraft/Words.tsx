import Intro from "@content/stations/aircraft/intro.mdx";
import Lesson from "@content/stations/aircraft/lesson.mdx";
import About from "@content/stations/aircraft/rounds.mdx";
import { spans } from "@/engine/night";
import { stations } from "@/stations/generated/data";
import { Beat, Gap } from "@/ui/Beat";
import { Labels } from "./Labels";
import { Rounds } from "./Rounds";
import { BEATS } from "./station";
import "./words.css";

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
      <Labels />
    </>
  );
}
