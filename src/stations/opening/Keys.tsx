"use client";
// Press any letter to play it. Real buttons on the 3D letters, so mouse, touch and keyboard all work.
import { useEffect, useMemo } from "react";
import { coming, touch } from "@/audio";
import type { V3 } from "@/engine/contract";
import { Hotspot } from "@/ui/Hotspot";
import { letters } from "./hand";
import { PLOTS } from "./plan";
import { TUNE } from "./station";

const SHOWN: [number, number] = [0, 0.6];

export function Keys() {
  const spots = useMemo(() => PLOTS.wide.map((p, i) => {
    const q = PLOTS.tall[i], mid = (r: typeof p): V3 => [r.x + r.w / 2, r.y + r.h / 2, r.z];
    return { letter: p.letter, at: { wide: mid(p), tall: mid(q) }, size: { wide: [p.w, p.h] as [number, number], tall: [q.w, q.h] as [number, number] } };
  }), []);
  const play = (i: number, ask = false) => { letters.press(i); touch({ voice: "stone", note: TUNE[i], force: 0.75, pan: i / 5 - 0.7 }, ask); };
  // "Drop the marble" with reduced motion: the tune, without the journey.
  useEffect(() => {
    let timers: number[] = [];
    const tune = () => {
      timers.forEach(clearTimeout);
      // It waits for the sound to load, but never longer than a second and a half.
      let tries = 0;
      const begin = () => { timers = coming() && tries++ < 30 ? [window.setTimeout(begin, 50)] : TUNE.map((_, i) => window.setTimeout(() => play(i), 300 + i * 460)); };
      begin();
    };
    addEventListener("play-tune", tune);
    return () => { removeEventListener("play-tune", tune); timers.forEach(clearTimeout); };
  }, []);
  return (
    <div role="group" aria-label="The name, eight letters that play a tune">
      {spots.map((s, i) => (
        <Hotspot key={i} station="opening" at={s.at} size={s.size} during={SHOWN} label={`Play the letter ${s.letter}`}
          onPress={() => play(i, true)} />
      ))}
    </div>
  );
}
