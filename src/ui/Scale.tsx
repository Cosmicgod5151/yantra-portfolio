"use client";
// The rim of a great dial, just inside the edge of the picture: right on wide screens, bottom on phones.
// It is the night from dusk to dawn in 24 parts, with one mark per station. The marble on it shows
// where you are. Laid out with CSS alone (see .scale), so it is there before any script runs.
import { useEffect, useRef, type CSSProperties } from "react";
import { find } from "@/engine/math";
import { world } from "@/engine/world";
import type { Stop } from "./Driver";

const at = (p: number) => ({ "--p": p }) as CSSProperties;
const PARTS = Array.from({ length: 25 }, (_, i) => i / 24);

export function Scale({ stops }: { stops: Stop[] }) {
  const marble = useRef<HTMLSpanElement>(null), list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const starts = stops.map((s) => s.start);
    let here = -1;
    const move = () => {
      marble.current?.style.setProperty("--p", world.progress.toFixed(4));
      const i = find(starts, world.progress);
      if (i === here) return;
      here = i;
      list.current?.querySelectorAll("a").forEach((a, k) => { if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    move();
    return world.listen(move);
  }, [stops]);
  return (
    <nav className="scale" aria-label="Stations of the night">
      <div className="dial">
        {PARTS.map((p, i) => <i key={i} className={i % 6 ? "part" : "part long"} style={at(p)} />)}
        <b className="end" style={at(0)} aria-hidden="true"><span>Dusk</span></b>
        <b className="end" style={at(1)} aria-hidden="true"><span>Dawn</span></b>
        <ol ref={list}>
          {stops.map((s) => (
            <li key={s.slug} style={at(s.start)}>
              <a href={`#${s.slug}`} onClick={(e) => {
                if (!world.glide) return;
                e.preventDefault();
                world.glide(s.start + (s.end - s.start) * 0.02, 1.6);
                history.replaceState(null, "", `#${s.slug}`);
              }}><span>{s.title}</span></a>
            </li>
          ))}
        </ol>
        <span className="here" ref={marble} style={at(0)} data-marble />
      </div>
    </nav>
  );
}
