"use client";
// What stays on screen all night: his name, the sound switch, "Read instead" and the scale.
// The scale is the rim of a great stone dial that reaches in from the edge of the screen. One long mark
// per station; the marble on it shows where you are. Press a mark to go there.
import profile from "@content/profile.json";
import { useEffect, useRef, useState } from "react";
import { world } from "@/engine/world";
import type { Stop } from "./Driver";

export function Frame({ stops }: { stops: Stop[] }) {
  const [sound, setSound] = useState(false), [away, setAway] = useState(false);
  useEffect(() => {
    // The opening has its own "Read instead" button. This one takes over as soon as that leaves the screen.
    const own = document.querySelector("[data-read-first]");
    if (!own) { setAway(true); return; }
    const seen = new IntersectionObserver(([e]) => setAway(!e.isIntersecting));
    seen.observe(own);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    // Tell the sky where these words are, so no star shines through them.
    const measure = () => {
      world.quiet = [...document.querySelectorAll(".ui-name, .ui-read, .ui-sound, .opening-links")].map((el) => el.getBoundingClientRect())
        .filter((r) => r.width && r.top >= 0 && r.bottom < innerHeight * 0.4).map((r) => [r.left, r.top, r.right, r.bottom]);
      world.touch();
    };
    measure();
    document.fonts?.ready.then(measure);
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [away, sound]);
  return (
    <header className="ui">
      <div className="ui-tools">
        <a className="ui-name" href="#opening">{profile.name}</a>
        {away && <a className="ui-read" href="/read">Read instead</a>}
        <button type="button" className="ui-sound" aria-pressed={sound} onClick={() => setSound(!sound)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" />{sound ? <path className="wave" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" /> : <path className="wave" d="m16 9.5 5 5m0-5-5 5" />}</svg>
          <span>{sound ? "Sound on" : "Sound off"}</span>
        </button>
      </div>
      <Scale stops={stops} />
    </header>
  );
}

/** The rim of the dial, long pixels from end to end and rise pixels at its middle. 0 is dusk, 1 is dawn. */
function rimOf(long: number, rise: number) {
  const R = (long ** 2 / 4 + rise ** 2) / (2 * rise);
  /** A point on the rim, or a little inside it: along the edge of the screen, and how far in from that edge. */
  return (p: number, inside = 0): [number, number] => {
    const a = Math.asin(((0.07 + p * 0.86 - 0.5) * long) / R), tidy = (v: number) => Math.round(v * 100) / 100;
    return [tidy(long / 2 + Math.sin(a) * (R - inside)), tidy(rise - R + Math.cos(a) * (R - inside))];
  };
}

function Scale({ stops }: { stops: Stop[] }) {
  return (
    <nav className="scale" aria-label="Stations">
      <Rim stops={stops} long={700} rise={24} className="scale-down" down />
      <Rim stops={stops} long={390} rise={22} className="scale-across" />
      <ol>
        {stops.map((s) => (
          <li key={s.slug} style={{ "--t": 0.07 + s.start * 0.86 } as React.CSSProperties}>
            <a href={`#${s.slug}`} onClick={(e) => { if (world.scrollTo) { e.preventDefault(); world.scrollTo(s.start, 2.4); } }}><span>{s.title}</span></a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Rim({ stops, long, rise, down = false, className }: { stops: Stop[]; long: number; rise: number; down?: boolean; className: string }) {
  const marble = useRef<SVGCircleElement>(null), rim = rimOf(long, rise), r = 8, tall = rise + r * 2;
  // Drawn lying along the bottom. Standing on the right edge is the same drawing with its two directions swapped.
  const at = ([x, y]: [number, number]): [number, number] => { const across = Math.round((tall - y) * 100) / 100; return down ? [across, x] : [x, across]; };
  const text = (p: [number, number]) => at(p).join(" ");
  const mark = (p: number, l: number) => `M${text(rim(p, 4))}L${text(rim(p, 4 + l))}`;
  useEffect(() => world.listen(() => {
    const [x, y] = at(rim(world.progress, -r + 2));
    marble.current?.setAttribute("cx", String(x));
    marble.current?.setAttribute("cy", String(y));
  }));
  const edge = Array.from({ length: 33 }, (_, i) => -0.0815 + (i / 32) * 1.163).map((p) => text(rim(p))), [cx, cy] = at(rim(0, -r + 2));
  return (
    <svg className={className} viewBox={down ? `0 0 ${tall} ${long}` : `0 0 ${long} ${tall}`} preserveAspectRatio={down ? "xMaxYMid meet" : "xMidYMax meet"} aria-hidden="true">
      <path className="scale-stone" d={`M${edge.join("L")}L${text([long, -2])}L${text([0, -2])}Z`} />
      <path className="scale-small" d={Array.from({ length: 49 }, (_, i) => mark(i / 48, i % 4 ? 3 : 6)).join("")} />
      <path className="scale-long" d={stops.map((s) => mark(s.start, 12)).join("")} />
      <circle ref={marble} className="scale-marble" cx={cx} cy={cy} r={r} />
    </svg>
  );
}
