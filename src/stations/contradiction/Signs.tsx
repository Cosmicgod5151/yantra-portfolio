"use client";
// The names of the three cups, on the wall in front of them. The one that holds the marble is lit.
import { Fragment } from "react";
import type { V3 } from "@/engine/contract";
import { useSignal } from "@/engine/signal";
import { Pin } from "@/ui/Pin";
import { CUPS, JOURNEY, OUT, VERDICTS, outAt } from "./plan";
import { SLUG, holds } from "./sort";

const SHOWN: [number, number] = [0.06, 0.97], HELD: [number, number] = [JOURNEY.marks.lands, JOURNEY.marks.poured];
const SIGNS = VERDICTS.map((name) => ({ name, at: [CUPS[name][0] + 2.4, 0.4 + outAt(CUPS[name][0] + 2.4) / 2 - 0.15, OUT.z + 1.36] as V3 }));

export function Signs() {
  const now = useSignal(holds, null);
  return SIGNS.map((s) => (
    <Fragment key={s.name}>
      <Pin station={SLUG} at={s.at} during={SHOWN} className="cup-sign">{s.name}</Pin>
      <div aria-hidden="true"><Pin station={SLUG} at={s.at} during={HELD} className={`cup-sign ${now === s.name ? "lit" : "unlit"}`}>{s.name}</Pin></div>
    </Fragment>
  ));
}
