"use client";
// The names of the three cups, on the wall in front of them: the one that holds the marble is lit.
// And the four parts of a finding, each over its arch from the moment the arch lights up.
import { Fragment, useSyncExternalStore } from "react";
import type { V3 } from "@/engine/contract";
import { useSignal } from "@/engine/signal";
import { Pin } from "@/ui/Pin";
import { CUPS, JOURNEY, OUT, TOWER, TOWER_X, VERDICTS, outAt } from "./plan";
import { SLUG, holds } from "./sort";

const SHOWN: [number, number] = [0.06, 0.97], HELD: [number, number] = [JOURNEY.marks.lands, JOURNEY.marks.poured];
const BEAT: [number, number] = [JOURNEY.marks.parts, JOURNEY.marks.parted];
const SIGNS = VERDICTS.map((name) => ({ name, at: [CUPS[name][0] + 2.4, 0.4 + outAt(CUPS[name][0] + 2.4) / 2 - 0.15, OUT.z + 1.36] as V3 }));

const PARTS = ["who", "tried", "against", "measured"].map((name, i) => {
  const { r, foot, arches } = TOWER, a = ((arches.first + (i * 360) / arches.count) * Math.PI) / 180;
  return { name, at: [-TOWER_X + Math.sin(a) * r, foot + arches.heights[i] + 0.95, Math.cos(a) * r] as V3, during: [JOURNEY.knocks[i + 1] / JOURNEY.seconds, JOURNEY.marks.parted] as [number, number] };
});

export function Signs() {
  const now = useSignal(holds, null);
  // With reduced motion there is one still picture, so all four stand there from the start.
  const calm = useSyncExternalStore(() => () => {}, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  return <>{SIGNS.map((s) => (
    <Fragment key={s.name}>
      <Pin station={SLUG} at={s.at} during={SHOWN} className="cup-sign">{s.name}</Pin>
      <div aria-hidden="true"><Pin station={SLUG} at={s.at} during={HELD} className={`cup-sign ${now === s.name ? "lit" : "unlit"}`}>{s.name}</Pin></div>
    </Fragment>
  ))}
  {PARTS.map((p) => <Pin key={p.name + calm} station={SLUG} at={p.at} during={calm ? BEAT : p.during} align={p.name === "who" ? "right" : "middle"} className="arch-sign">{p.name}</Pin>)}</>;
}
