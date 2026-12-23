"use client";
// The names of the three cups, on the wall in front of them. The one that holds the marble is lit.
import type { V3 } from "@/engine/contract";
import { useSignal } from "@/engine/signal";
import { Pin } from "@/ui/Pin";
import { CUPS, FIRST, OUT, VERDICTS, verdictOf } from "./plan";
import { SLUG, says } from "./sort";

const SHOWN: [number, number] = [0.06, 0.97];
const SIGNS = VERDICTS.map((name) => ({ name, at: [CUPS[name][0] + 1.7, 1.45, OUT.z + 1.36] as V3 }));

export function Signs() {
  const now = verdictOf(useSignal(says, FIRST));
  return SIGNS.map((s) => <Pin key={s.name} station={SLUG} at={s.at} during={SHOWN} className={`cup-sign${now === s.name ? " now" : ""}`}>{s.name}</Pin>);
}
