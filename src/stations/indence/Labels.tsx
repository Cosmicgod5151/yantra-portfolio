"use client";
// Words that belong to things in the well: on the tablets, the ruler, the towers. Real text, laid flat on
// the wall it stands on, so it leans the way the stone does.
import { useEffect, useRef, type ReactNode } from "react";
import { ramp } from "@/engine/math";
import { useSignal } from "@/engine/signal";
import { world } from "@/engine/world";
import type { V3 } from "@/engine/contract";
import { Pin } from "@/ui/Pin";
import claims from "../../../public/data/indence-claims.json";
import runs from "../../../public/data/indence-runs.json";
import { LATER, columnX } from "./Benchmark";
import { TICKS } from "./Drawing";
import { MAP, PLAN, PLOT, onRuler } from "./plan.mjs";
import { SYSTEMS, TOWER } from "./Score";
import { onPans } from "./Scales";
import { firstAt } from "./Shelf";
import { SLOT, WORDS } from "./Slots";
import { STOP, question, story, weighed, type Question } from "./state";
import { BEATS } from "./station";
import { TABLET } from "./Tablet";
import { MARKS } from "./track";
import { studyOf } from "./Weigh";

const m = MARKS.wide, RUNS = "public/data/indence-runs.json", CLAIMS = "public/data/indence-claims.json";
/** A point of instrument k, measured from the middle of its foot. */
const on = (k: number, [x, y, z]: V3) => { const at = (l: "wide" | "tall"): V3 => { const [a, b, c] = PLAN[l].stand(k); return [a + x, b + y, c + z]; }; return { wide: at("wide"), tall: at("tall") }; };

const SLOTS = ["Treatment", "Disease", "Biomarker", "Setting"].map((name, i) => ({ name, label: on(2, [-7.5, SLOT.y(i) + SLOT.h / 2, SLOT.z]), word: on(2, [SLOT.x, SLOT.y(i) + SLOT.h / 2, 2.8]), empty: on(2, [SLOT.x, SLOT.y(i) + SLOT.h / 2, 1.2]) }));
const LAMPS = [on(3, [-6.5, MAP.at[1] + 1.35, MAP.at[2] + 1]), on(3, [6.4, MAP.at[1] + 1.35, MAP.at[2] + 1])];
const BENCH = [["1st", columnX(0)], ["10th", columnX(9)], ["later", columnX(LATER) + 0.25], ["lost", columnX(13) + 0.45]].map(([name, x]) => ({ name: String(name), at: on(4, [Number(x), 0.52, 3.02]) }));
const FIRST = on(4, [firstAt[0] + 0.6, 16.2, 2.6]);
const MARKED = TICKS.map((t) => ({ t, at: on(5, [onRuler(t), 1.25, 2.24]) }));
const SIDE = { better: on(5, [PLOT.left + 0.2, PLOT.high + 1.7, 0.6]), same: on(5, [onRuler(1), PLOT.high + 1.7, 0.6]) };
const CUT = on(6, [-TABLET.w / 2 + 0.95, TABLET.high.wide - 1.05, TABLET.z + 0.02]), CUT_TALL = on(6, [-TABLET.w / 2 + 0.8, TABLET.high.tall - 1.1, TABLET.z + 0.02]);
const CUT_AT = { wide: CUT.wide, tall: CUT_TALL.tall };
const NAMES = SYSTEMS.map((_, i) => { const at = (l: "wide" | "tall"): V3 => [TOWER.x(i), PLAN[l].plain + TOWER.h + 2.6, TOWER.z + TOWER.d / 2]; return { wide: at("wide"), tall: at("tall") }; });

const at = (from: number, to: number): [number, number] => [from, to];
const SEEN = {
  slots: at(m.in2 - 0.004, m.out2 + 0.006), words: [1, 2, 3, 4].map((i) => at(m["slot" + i] + 0.0125, m.out2 + 0.006)), lamps: at(m.lampA, m.out3 + 0.006), lampB: at(m.lampB, m.out3 + 0.006),
  first: at(m.in4 - 0.004, m.out4 + 0.004), ruler: at(m.in5 - 0.004, m.out5 + 0.006), pans: at(m.in7, m.out7 + 0.004), towers: at(BEATS.score[0] - 0.012, 1), cut: at(m.in6 - 0.002, m.out6 + 0.006),
};
const Wall = ({ className = "", ...rest }: { at: { wide: V3; tall: V3 } | V3; during: [number, number]; align?: "middle" | "left" | "right" | "top" | "bottom"; className?: string; children: ReactNode; "data-real"?: string }) => <Pin station="indence" className={`on-wall ${className}`} {...rest} />;

/** The words on the stones of level k. 8 is the scoreboard. They stand beside that level's block of words, so the keyboard meets them there. */
export function Labels({ k }: { k: number }) {
  const q = useSignal(question, "answered" as Question), row = useSignal(weighed, null), door = useSignal(story, 0), stop = STOP[q];
  if (k === 2 && stop >= 2) return (
    <>
      {SLOTS.map((s) => <Wall key={s.name} at={s.label} during={SEEN.slots} align="left" className="slot-name">{s.name}</Wall>)}
      {SLOTS.map((s, i) => { const word = WORDS[q][i]; return word
        ? <Wall key={i} at={s.word} during={SEEN.words[i]} className="slot-word" data-real={RUNS}>{word.split(" ").map((w, n) => <span key={n}>{n ? "\u00a0" : ""}{w}</span>)}</Wall>
        : <Wall key={i} at={s.empty} during={SEEN.words[i]} className="slot-empty">{q === "paneer" ? "nothing" : "not said"}</Wall>; })}
    </>
  );
  if (k === 3 && stop >= 3) return <><Wall at={LAMPS[0]} during={SEEN.lamps} className="lamp" align="right">By meaning</Wall><Wall at={LAMPS[1]} during={SEEN.lampB} className="lamp" align="left">By word</Wall></>;
  if (k === 4) return door === 4
    ? <>{BENCH.map(({ name, at: p }) => <Wall key={name} at={p} during={SEEN.first} className="bench" data-real="public/data/indence-ranks.json">{name}</Wall>)}</>
    : stop > 4 ? <Wall at={FIRST} during={SEEN.first} className="first" align="bottom">First result</Wall> : null;
  if (k === 5) return (
    <>
      {MARKED.map(({ t, at: p }) => <Wall key={t} at={p} during={SEEN.ruler} className="tick" data-real={CLAIMS}>{t}</Wall>)}
      <Wall at={SIDE.better} during={SEEN.ruler} className="side" align="left">Better with the treatment</Wall>
      <Wall at={SIDE.same} during={SEEN.ruler} className="side">No difference</Wall>
    </>
  );
  if (k === 6 && stop > 6) return <Wall at={CUT_AT} during={SEEN.cut} align="top" className="cut" data-real={RUNS}><Claims /></Wall>;
  if (k === 7 && row !== null) return <><Wall at={onPans.study} during={SEEN.pans} className="load" data-real={CLAIMS}>{claims.passages[studyOf[row]].est.toFixed(2)}</Wall><Wall at={onPans.claim} during={SEEN.pans} className="load claim" data-real={CLAIMS}>{short(row)}</Wall></>;
  if (k === 8) return <>{["AI alone", "AI with a search", "Indence"].map((n, i) => <Wall key={n} at={NAMES[i]} during={SEEN.towers} align="bottom" className="tower-name">{n}</Wall>)}</>;
  return null;
}

/** The recorded answer, cut into the stone line by line while the marble rolls along the foot of the tablet. */
function Claims() {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const cut = () => {
      const place = world.place, u = place?.segment.station.slug === "indence" ? place.u : 0;
      box.current?.querySelectorAll("li").forEach((li, i) => li.style.setProperty("--cut", `${(100 * ramp(m["carve" + i], m["carve" + (i + 1)], u)).toFixed(1)}%`));
    };
    cut();
    return world.listen(cut);
  }, []);
  return (
    <ol ref={box}>
      {runs.answered.claims.map((c, i) => <li key={i}>{c.text} {c.cites.map((n) => { const s = runs.answered.candidates[n]; return <a key={n} href={`https://pmc.ncbi.nlm.nih.gov/articles/${s.pmcid}/`} target="_blank" rel="noreferrer">Passage {s.fusedRank}</a>; })}</li>)}
    </ol>
  );
}
/** What a test claim says, short enough for its tile. */
function short(i: number) {
  const r = claims.rows[i];
  if (r.kind === "significance_flip") return "no effect";
  if (r.kind === "unreported") return "over 80s";
  return /ratio of ([\d.]+)/.exec(r.claim)?.[1].replace(/\.$/, "") ?? "";
}
