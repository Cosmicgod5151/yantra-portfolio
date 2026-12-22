"use client";
// The way round: a curved measuring scale with one mark per station, down the right edge
// (along the bottom on phones). The marble on it shows where you are.
import { useEffect, useRef, type CSSProperties } from "react";
import { find } from "@/engine/math";
import { world } from "@/engine/world";
import type { Stop } from "./Driver";

/** How far the scale bends away from the edge: 0 at both ends, 1 in the middle. */
const bend = (t: number) => 1 - (t * 2 - 1) ** 2;
const at = (t: number) => ({ "--t": t, "--bend": bend(t) }) as CSSProperties;
const TICKS = 48;

export function Scale({ stops }: { stops: Stop[] }) {
  const nav = useRef<HTMLElement>(null), marble = useRef<HTMLSpanElement>(null), n = stops.length;
  useEffect(() => {
    const starts = stops.map((s) => s.start);
    let here = -1;
    const show = () => {
      const i = find(starts, world.progress), s = stops[i], t = (i + (world.progress - s.start) / (s.end - s.start || 1)) / n;
      marble.current?.style.setProperty("--t", t.toFixed(4));
      marble.current?.style.setProperty("--bend", bend(t).toFixed(4));
      if (i === here) return;
      here = i;
      nav.current?.querySelectorAll("a").forEach((a, k) => { if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    show();
    return world.listen(show);
  }, [stops, n]);
  const line = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return `${i ? "L" : "M"}${(bend(t) * 100).toFixed(2)} ${(t * 100).toFixed(2)}`; }).join("");
  return (
    <nav className="scale ui" aria-label="Stations of the night" ref={nav}>
      <svg className="scale-band" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={line} vectorEffect="non-scaling-stroke" /></svg>
      {Array.from({ length: TICKS + 1 }, (_, i) => <i key={i} className="scale-tick" style={at(i / TICKS)} />)}
      <ol>
        {stops.map((s, i) => (
          <li key={s.slug} style={at((i + 0.5) / n)}>
            <a href={`#${s.slug}`} onClick={(e) => {
              if (!world.glide) return;
              e.preventDefault();
              world.glide(s.start + (s.end - s.start) * 0.02, 1.6);
              history.replaceState(null, "", `#${s.slug}`);
            }}><span>{s.title}</span></a>
          </li>
        ))}
      </ol>
      <span className="scale-marble" ref={marble} style={at(0)} aria-hidden="true" />
    </nav>
  );
}
