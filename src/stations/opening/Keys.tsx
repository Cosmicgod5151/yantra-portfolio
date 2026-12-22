"use client";
// Press any letter to play it. Real buttons on the 3D letters, so mouse, touch and keyboard all work.
import { useMemo } from "react";
import { touch } from "@/audio";
import type { V3 } from "@/engine/contract";
import { Hotspot } from "@/ui/Hotspot";
import { letters } from "./hand";
import { PLOTS } from "./plan";
import { TUNE } from "./station";

const SHOWN: [number, number] = [0, 0.62];

export function Keys() {
  const spots = useMemo(() => PLOTS.wide.map((p, i) => {
    const q = PLOTS.tall[i], mid = (r: typeof p): V3 => [r.x + r.w / 2, r.y + r.h / 2, r.z];
    return { letter: p.letter, at: { wide: mid(p), tall: mid(q) }, size: { wide: [p.w, p.h] as [number, number], tall: [q.w, q.h] as [number, number] } };
  }), []);
  return (
    <div role="group" aria-label="The name, eight letters that play a tune">
      {spots.map((s, i) => (
        <Hotspot key={i} station="opening" at={s.at} size={s.size} during={SHOWN} label={`Play the letter ${s.letter}`}
          onPress={() => { letters.press(i); touch({ voice: "stone", note: TUNE[i], force: 0.75, pan: i / 5 - 0.7 }); }} />
      ))}
    </div>
  );
}
