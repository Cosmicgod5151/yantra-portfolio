"use client";
// The rim of a great dial, just inside the edge of the picture: right on wide screens, bottom on phones.
// It is the night from dusk to dawn in 24 parts, with one mark per station. The marble on it shows
// where you are. Laid out with CSS alone (see .scale), so it is there before any script runs.
import { useEffect, useRef, type CSSProperties } from "react";
import { world } from "@/engine/world";
import type { Stop } from "./Driver";

const at = (p: number) => ({ "--p": p }) as CSSProperties;
const PARTS = Array.from({ length: 25 }, (_, i) => i / 24);

export function Scale({ stops }: { stops: Stop[] }) {
  const marble = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const move = () => marble.current?.style.setProperty("--p", world.progress.toFixed(4));
    move();
    return world.listen(move);
  }, []);
  return (
    <nav className="ui scale" aria-label="Places in the night">
      <div className="dial">
        {PARTS.map((p, i) => <i key={i} className={i % 6 ? "part" : "part long"} style={at(p)} />)}
        <b className="end" style={at(0)}><span>Dusk</span></b>
        <b className="end" style={at(1)}><span>Dawn</span></b>
        <ol>
          {stops.map((s) => (
            <li key={s.slug} style={at(s.start)}>
              <a href={`#${s.slug}`} onClick={(e) => { if (!world.scrollTo) return; e.preventDefault(); world.scrollTo(s.start + 1e-4, 1.6); }}><span>{s.title}</span></a>
            </li>
          ))}
        </ol>
        <span className="here" ref={marble} style={at(0)} />
      </div>
    </nav>
  );
}
