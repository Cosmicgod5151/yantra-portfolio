"use client";
// Point at a heap, or press it, to see which papers it is made of. Each heap has its own note of the last chord.
import { useMemo } from "react";
import { touch } from "@/audio";
import type { V3 } from "@/engine/contract";
import { Hotspot } from "@/ui/Hotspot";
import { heaps } from "./heaps.mjs";

const SHOWN: [number, number] = [0.88, 1], CHORD = ["D3", "A3", "D4", "F#4", "A4"];

export function Names({ list }: { list: { short: string; names: string; count: number }[] }) {
  const spots = useMemo(() => {
    const counts = list.map((f) => f.count), wide = heaps(counts, "wide"), tall = heaps(counts, "tall");
    // On a phone the heaps are small: the place to press is larger than the heap.
    const thumb: [number, number] = [8, 8.2], at = (h: (typeof wide)[number]): V3 => [h.x, h.h * 0.42, h.z], size = (h: (typeof wide)[number]): [number, number] => [h.r * 1.7, h.h * 1.25];
    return list.map((f, i) => ({ ...f, at: { wide: at(wide[i]), tall: at(tall[i]) }, size: { wide: size(wide[i]), tall: thumb } }));
  }, [list]);
  return (
    <div role="group" aria-label="Five heaps of papers, one grain each" data-real="public/data/papers.json">
      {spots.map((s, i) => (
        <Hotspot key={s.names} station="contact" at={s.at} size={s.size} during={SHOWN} className={`heap heap-${i}`} label={`${s.names}: ${s.count.toLocaleString("en")} papers`}
          onPress={() => touch({ voice: i < 2 ? "bowl" : "brass", note: CHORD[i], force: 0.55, pan: i / 2.5 - 0.8 })}>
          <span className="heap-name"><b>{s.count.toLocaleString("en")} papers</b>{s.names}</span>
          <span className="heap-tag" aria-hidden="true"><b>{s.count.toLocaleString("en")}</b>{s.short}</span>
        </Hotspot>
      ))}
    </div>
  );
}
