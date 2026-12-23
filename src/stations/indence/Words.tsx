// The words of the well, one block for each level. They stand still while the marble works beside them.
import Appraise from "@content/stations/indence/appraise.mdx";
import Buried from "@content/stations/indence/buried.mdx";
import GateWords from "@content/stations/indence/gate.mdx";
import HalfSearch from "@content/stations/indence/half-search.mdx";
import MadeOf from "@content/stations/indence/made-of.mdx";
import Intro from "@content/stations/indence/intro.mdx";
import Next from "@content/stations/indence/next.mdx";
import Rank from "@content/stations/indence/rank.mdx";
import Scores from "@content/stations/indence/scores.mdx";
import SearchWords from "@content/stations/indence/search.mdx";
import Understand from "@content/stations/indence/understand.mdx";
import Verify from "@content/stations/indence/verify.mdx";
import WaterWords from "@content/stations/indence/water.mdx";
import Write from "@content/stations/indence/write.mdx";
import type { MDXContent } from "mdx/types";
import { Fragment, type ReactNode } from "react";
import { shareText } from "@/app/read/parts";
import { spans } from "@/engine/night";
import { stations } from "@/stations/generated/data";
import { Beat } from "@/ui/Beat";
import { Fact } from "@/ui/Fact";
import { Choice, Proof, Reached, Onward } from "./Choice";
import { Count } from "./Counts";
import { Labels } from "./LabelsLater";
import { Stars } from "./Stars";
import { BEATS } from "./station";
import { CloseDoor, Flip, LogLine, Room, SideDoor, Switch } from "./Stories";
import { TECH, Tech } from "./Tech";
import { Weigh } from "./Weigh";
import "./words.css";

/** Always there where an answer is shown. */
const Safety = () => <p className="safety">Research prototype. Not a medical device and not clinically validated.</p>;
const parts = {
  Text: ({ children }: { children?: ReactNode }) => <div className="text">{children}</div>,
  Share: ({ id }: { id: string }) => <Fact id={id}>{shareText(id)}</Fact>,
  Count, Safety, SideDoor, Weigh, Switch, LogLine, CloseDoor,
  Tech: () => <Tech tools={TECH} />,
  Credit: () => <><p className="credit">Designed and built by Ashirwad Pratap Singh.</p><Safety /></>,
  Flip: () => <Flip before={<Count id="topTenBefore" />} after={<Count id="topTenAfter" />} better={<Fact id="indence.ranks.better" />} worse={<Fact id="indence.ranks.worse" />} />,
};

/** The point of the whole night where the question is picked, for "Try another question". */
const middle = (beat: string) => { const s = spans(stations).find((x) => x.slug === "indence")!; return s.start + ((s.end - s.start) * (BEATS[beat][0] + BEATS[beat][1])) / 2; };
const RIM = middle("pick"), WATER = middle("water");

const LEVELS: { Words: MDXContent; story?: { door: 3 | 4; Tale: MDXContent } }[] = [
  { Words: GateWords }, { Words: Understand }, { Words: SearchWords, story: { door: 3, Tale: HalfSearch } }, { Words: Rank, story: { door: 4, Tale: Buried } }, { Words: Appraise }, { Words: Write }, { Words: Verify },
];

function Level({ k, Words, story }: { k: number } & (typeof LEVELS)[number]) {
  const [from, to] = BEATS["level" + k];
  const own = <Words components={{ ...parts, Proof: ({ children }: { children?: ReactNode }) => <Proof k={k} rim={RIM} end={WATER}>{children}</Proof> }} />;
  return (
    <Beat from={from} to={to} hold={k === 3 || k === 4 || k === 7 ? 0.9 : 0.7} className={`well ${k % 2 ? "to-right" : "to-left"} level-${k}`}>
      {story ? <Room door={story.door} tale={<story.Tale components={parts} />}>{own}</Room> : <div className="level">{own}</div>}
    </Beat>
  );
}

export default function Words() {
  const beat = (name: string, hold: number, className: string, children: ReactNode) => <Beat from={BEATS[name][0]} to={BEATS[name][1]} hold={hold} className={`well ${className}`}><div className="level">{children}</div></Beat>;
  return (
    <>
      {beat("intro", 0.6, "at-intro", <><Intro components={parts} /><p className="onward-row"><Onward rim={RIM} /> <span>or scroll on</span></p></>)}
      {beat("pick", 0.7, "at-pick", <Choice />)}
      {LEVELS.map((l, i) => <Fragment key={i}><Level k={i + 1} {...l} /><Labels k={i + 1} /></Fragment>)}
      {beat("water", 0.8, "at-water", <Reached rim={RIM}><WaterWords components={parts} /></Reached>)}
      <Stars />
      {beat("score", 0.9, "at-score", <Scores components={parts} />)}
      <Labels k={8} />
      {beat("next", 0.6, "at-next", <Next components={parts} />)}
      {beat("made", 0.5, "at-made", <MadeOf components={parts} />)}
    </>
  );
}
