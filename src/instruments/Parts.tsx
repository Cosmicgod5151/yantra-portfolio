"use client";
// The hands-on part of a ready-made instrument: press any piece of it to play it.
import { useMemo } from "react";
import { touch } from "@/audio";
import type { V3 } from "@/engine/contract";
import { Hotspot } from "@/ui/Hotspot";
import { handOf } from "./hand";
import { ARC, BOWL, DIAL, FLOOR, TOWERS, X, landings, type Instrument } from "./plans";

const NTH = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"], SHOWN: [number, number] = [0.14, 0.92];
type Piece = { name: string; at: V3; size: [number, number]; step: number };

function pieces(kind: Instrument, stages: number): Piece[] {
  if (kind === "well") return landings(stages).map(({ x, w, top }, i) => ({ name: `the ${NTH[i]} step`, at: [x + w / 2, (top + FLOOR) / 2, 3.5], size: [w, top - FLOOR], step: [0, 2, 4, 3, 1, 0, -2][i % 7] }));
  if (kind === "towers") return [-1, 1].map((side, i) => ({ name: `the ${NTH[i]} tower`, at: [X + side * (TOWERS.gap / 2 + TOWERS.r), FLOOR + TOWERS.h / 2, TOWERS.r], size: [TOWERS.r * 2, TOWERS.h], step: i * 2 }));
  if (kind === "arc") return [{ name: "the arc", at: [X, ARC.y - ARC.r / 2, 2.5], size: [ARC.r * 2, ARC.r], step: 0 }];
  if (kind === "dial") return [{ name: "the dial", at: [X, DIAL.y - 1, 0], size: [DIAL.r * 2, 10], step: 0 }];
  return [{ name: "the bowl", at: [X, BOWL.y - 5, 0], size: [BOWL.r * 2, 13], step: 0 }];
}

export function Parts({ slug, kind, stages = 4 }: { slug: string; kind: Instrument; stages?: number }) {
  const list = useMemo(() => pieces(kind, stages), [kind, stages]), voice = kind === "well" || kind === "towers" ? "stone" : "brass";
  return (
    <div role="group" aria-label="The instrument. Press it to play it">
      {list.map((p, i) => <Hotspot key={p.name} station={slug} at={p.at} size={p.size} during={SHOWN} label={`Play ${p.name}`} onPress={() => { handOf(slug).press(i); touch({ voice, step: p.step, force: 0.7 }, true); }} />)}
    </div>
  );
}
