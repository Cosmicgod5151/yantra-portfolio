"use client";
// The courses as links. In the 3D world each lies on its tablet; without it they are a plain list.
import { useEffect, useRef } from "react";
import type { V3 } from "@/engine/contract";
import { hotspots, type Spot } from "@/engine/hotspots";
import { useSignal } from "@/engine/signal";
import type { Course } from "./courses";
import { held, hold, passing } from "./turning";

const Says = ({ c }: { c: Course }) => <><b>{c.name}</b> <span>{c.issuer}, <span className="when">{c.month}</span></span></>;
const useNow = () => { const p = useSignal(passing, 0), h = useSignal(held, null); return h ?? p; };

function Mark({ c, i, at, during, side }: { c: Course; i: number; at: V3; during: [number, number]; side: string }) {
  const ref = useRef<HTMLAnchorElement>(null), now = useNow();
  useEffect(() => {
    const w = c.featured ? 2.9 : 2.2, h = 4, spot: Spot = { el: ref.current!, station: "skills", at: { wide: at, tall: at }, size: { wide: [w, h], tall: [w, h] }, during };
    hotspots.add(spot);
    return () => { hotspots.delete(spot); };
  }, [at, c, during]);
  return (
    <a ref={ref} className={`course ${side}`} href={c.verify} target="_blank" rel="noreferrer" hidden data-now={now === i || undefined}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") hold(i); }} onPointerLeave={() => { if (document.activeElement !== ref.current) hold(null); }} onFocus={() => hold(i)} onBlur={() => hold(null)}>
      <span className="course-says"><Says c={c} /></span>
    </a>
  );
}
export function Marks({ list, places, during }: { list: Course[]; places: V3[]; during: [number, number] }) {
  return <ol className="courses" data-real="content/certificates.json">{list.map((c, i) => <li key={c.verify}><Mark c={c} i={i} at={places[i]} during={during} side={i < 4 ? "from-left" : "from-middle"} /></li>)}</ol>;
}

/** On a phone the course under the shadow is written out below the picture, with two buttons to move the shadow. */
export function Reader({ list }: { list: Course[] }) {
  const i = useNow(), c = list[i], go = (d: number) => hold((i + d + list.length) % list.length, true);
  return (
    <div className="reader" data-real="content/certificates.json">
      <a href={c.verify} target="_blank" rel="noreferrer"><Says c={c} /></a>
      <div className="reader-row">
        <button type="button" className="line-button" onClick={() => go(-1)}>Earlier</button>
        <button type="button" className="line-button" onClick={() => go(1)}>Later</button>
        <span>{i + 1} of {list.length}</span>
      </div>
    </div>
  );
}
