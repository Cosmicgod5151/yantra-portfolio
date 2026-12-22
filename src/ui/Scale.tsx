"use client";
// The way round the site: the rim of a stone dial, showing at the edge of the screen. One long mark per
// station, small marks for the night passing, and the marble where we are. Press a mark to go there.
import { useEffect, useRef } from "react";
import { world } from "@/engine/world";
import type { Stop } from "./Driver";

/** Where the finished night's eight stations begin, to engrave the rim before all of them are built. */
const PLAN = [0, 0.12, 0.42, 0.5, 0.62, 0.7, 0.8, 0.92];

/** A slice of a big circle, foot wide at its ends. t runs along the rim from 0 to 1, out is how far a point stands off it. */
function rim(length: number, rise: number, foot: number, pad: number, lying: boolean) {
  const r = (length * length / 4 + rise * rise) / (2 * rise), half = Math.asin(length / 2 / r);
  const at = (t: number, out = 0): [number, number] => {
    const a = (t * 2 - 1) * half, along = length / 2 + Math.sin(a) * (r + out), across = pad + r - Math.cos(a) * (r + out);
    return lying ? [along, across] : [across, along];
  };
  const all = pad + rise + foot, [w, h] = lying ? [length, all] : [all, length];
  const line = (a: [number, number], b: [number, number]) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  const body = lying ? `M0 ${h}V${h - foot}A${r} ${r} 0 0 1 ${w} ${h - foot}V${h}Z` : `M${w} 0H${w - foot}A${r} ${r} 0 0 0 ${w - foot} ${h}H${w}Z`;
  return { at, w, h, line, body };
}
const SHAPES = { wide: rim(620, 30, 0, 18, false), tall: rim(390, 16, 12, 18, true) };

export function Scale({ stops }: { stops: Stop[] }) {
  const ref = useRef<HTMLDivElement>(null), many = stops.length > 1;
  useEffect(() => {
    const move = () => ref.current?.querySelectorAll<SVGGElement>("[data-marble]").forEach((g) => {
      const [x, y] = SHAPES[g.dataset.marble as "wide"].at(0.07 + world.progress * 0.86, 7);
      g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    });
    move();
    return world.listen(move);
  }, []);
  const marks = many ? stops.map((s) => s.start) : PLAN;
  return (
    <div className="scale" ref={ref} {...(many && { role: "navigation", "aria-label": "Stations" })}>
      {(["wide", "tall"] as const).map((name) => {
        const s = SHAPES[name], along = (p: number) => 0.07 + p * 0.86;
        return (
          <svg key={name} className={name} viewBox={`0 0 ${s.w} ${s.h}`} aria-hidden="true">
            <path className="stone" d={s.body} />
            <path className="mark" strokeWidth="1.5" d={Array.from({ length: 49 }, (_, i) => s.line(s.at(along(i / 48), -4), s.at(along(i / 48), -9))).join("")} />
            <path className="mark" strokeWidth="3" d={marks.map((p) => s.line(s.at(along(p), -4), s.at(along(p), name === "wide" ? -17 : -15))).join("")} />
            <g data-marble={name} transform={`translate(${s.at(along(0), 7).map((v) => v.toFixed(2)).join(" ")})`}><circle r="8" fill="#E5372A" /><circle cx="-2.6" cy="-2.8" r="1.9" fill="#FFD9CF" /></g>
          </svg>
        );
      })}
      {many && (
        <ol>
          {stops.map((s) => (
            <li key={s.slug} style={{ "--t": 0.07 + s.start * 0.86 } as React.CSSProperties}>
              <a href={`#${s.slug}`} onClick={(e) => { if (!world.glide) return; e.preventDefault(); world.glide(s.start + (s.end - s.start) * 0.02, 1.6); history.replaceState(null, "", `#${s.slug}`); }}><span>{s.title}</span></a>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
