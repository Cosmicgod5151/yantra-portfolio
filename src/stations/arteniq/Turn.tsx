"use client";
// Turn the shadow. A real slider with 24 stops, one for each captured frame of the site. It moves the one number, so
// the marble, the shadow and the screen follow by themselves. While nobody drags, the marble's own roll moves it.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { world } from "@/engine/world";
import { Fact } from "@/ui/Fact";
import { Stone } from "./Stone";
import { FILM, KEYS, KEY_AT, frameAt } from "./plan";

const src = (n: number) => `/stations/arteniq/${String(n).padStart(2, "0")}.webp`;

export function Turn({ start, end, place }: { start: number; end: number; place: CSSProperties }) {
  const [n, setN] = useState(0), hand = useRef({ to: 0, until: 0 }), shown = useRef(0);
  useEffect(() => {
    const read = () => {
      const now = frameAt((world.progress - start) / (end - start)), h = hand.current;
      // The hand is ahead of the heavy marble: wait until it has caught up.
      if ((performance.now() < h.until && now !== h.to) || now === shown.current) return;
      shown.current = now;
      queueMicrotask(() => setN(now));
    };
    read();
    return world.listen(read);
  }, [start, end]);
  const go = (to: number) => {
    hand.current = { to, until: performance.now() + 900 };
    setN((shown.current = to));
    const p = start + (end - start) * KEY_AT[to];
    if (world.reduced || !world.night) world.jump?.(p); else world.glide?.(p, 0.25);
  };
  const { time, shows } = FILM[n];
  return (
    <>
      {/* Without the 3D world the frame lies on the poster's own screen. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="turn-still" style={place} src={src(n)} width={1280} height={800} alt="" loading="lazy" />
      <Stone><div className="turn-shadow">
      <p className="timecode" data-real="public/stations/arteniq/frames.json">{time}</p>
      <p className="shows">{shows}</p>
      <label htmlFor="frame"><b>Turn the shadow.</b> <Fact id="arteniq.frames" /> marks, <Fact id="arteniq.frames" /> real frames.</label>
      <div className="strip">
        <input aria-label="Turn the shadow" id="frame" type="range" min={0} max={KEYS - 1} step={1} value={n} onChange={(e) => go(Number(e.target.value))} data-real="public/stations/arteniq/frames.json" aria-valuetext={`Frame ${n + 1}. ${shows}`} />
      </div>
    </div></Stone>
    </>
  );
}
