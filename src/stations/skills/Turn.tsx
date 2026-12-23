"use client";
// The control for the rings: take one, turn it, read which projects used the skill at the pointer.
// The strip is a real slider, so dragging and the arrow keys work. The rings themselves can be dragged too.
import { Fragment, useEffect, useId, useRef } from "react";
import { hotspots, type Spot } from "@/engine/hotspots";
import { useSignal } from "@/engine/signal";
import { GoTo } from "./GoTo";
import type { Project, Ring } from "./rings";
import { drag, hand, live, picks, take, turnTo } from "./turning";

/** Three rings, the one in hand filled in. */
const Rings = ({ which }: { which: number }) => (
  <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
    {[3.4, 8.4, 13.4].map((r, i) => <circle key={r} cx="16" cy="16" r={r} fill="none" stroke="currentColor" strokeWidth={i === which ? 4.6 : 1.3} />)}
  </svg>
);
const Arrow = ({ back }: { back?: boolean }) => <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d={back ? "M14 2 L4 10 L14 18 Z" : "M6 2 L16 10 L6 18 Z"} fill="currentColor" /></svg>;

export function Turn({ rings, projects }: { rings: Ring[]; projects: Project[] }) {
  const now = useSignal(hand, 0), at = [useSignal(picks[0], 0), useSignal(picks[1], 0), useSignal(picks[2], 0)], id = useId();
  const { name, skills } = rings[now], n = skills.length, i = at[now], skill = skills[i];
  return (
    <div className="sk-turn">
      <fieldset className="sk-turn-rings">
        <legend>Ring</legend>
        {rings.map((r, k) => (
          <label key={r.name}><input type="radio" name="sk-ring" value={r.name} checked={k === now} onChange={() => take(k)} /><Rings which={k} /><span>{r.name}</span></label>
        ))}
      </fieldset>
      <div className="sk-turn-row">
        <button type="button" aria-label="Turn back" onClick={() => turnTo(now, i - 1, n)}><Arrow back /></button>
        <div className="sk-turn-way">
          <div className="sk-turn-marks" aria-hidden="true">{skills.map((s, k) => <i key={s.name} className={`${s.used.length ? "sk-used" : ""} ${k === i ? "sk-at" : ""}`} style={{ left: `${n > 1 ? (k / (n - 1)) * 100 : 50}%` }} />)}</div>
          <input id={id} name="skill" type="range" min={0} max={n - 1} step={1} value={i} aria-label={`Turn the ring: ${name}`} aria-valuetext={skill.name} onChange={(e) => turnTo(now, Number(e.target.value), n)} />
        </div>
        <button type="button" aria-label="Turn on" onClick={() => turnTo(now, i + 1, n)}><Arrow /></button>
      </div>
      <div className="sk-turn-says" aria-live="polite">
        <p className="sk-turn-skill">{skill.name}</p>
        {skill.used.length
          ? <p>Used in {skill.used.map((p, k, all) => <Fragment key={p}>{k > 0 && k === all.length - 1 && "and "}<span><GoTo slug={projects[p].slug}>{projects[p].title}</GoTo>{k === all.length - 1 ? "." : k < all.length - 2 && ","}</span>{k < all.length - 1 && " "}</Fragment>)}</p>
          : <p>No project here uses it.</p>}
      </div>
    </div>
  );
}

/** The skill at the pointer: a flag on the sight, which stands over the ring in hand. */
export function Picked({ rings, ring }: { rings: Ring[]; ring: number }) {
  const now = useSignal(hand, 0), at = [useSignal(picks[0], 0), useSignal(picks[1], 0), useSignal(picks[2], 0)];
  return <span className="sk-tag sk-picked" data-out={now === ring || undefined}>{rings[ring].skills[at[ring]].name}</span>;
}

/** The project an arm points at. The links are in the panel, so these are only for the eye. */
export function Tag({ rings, projects, arm }: { rings: Ring[]; projects: Project[]; arm: number }) {
  const now = useSignal(hand, 0), at = [useSignal(picks[0], 0), useSignal(picks[1], 0), useSignal(picks[2], 0)];
  const project = rings[now].skills[at[now]].used[arm];
  return <span className="sk-tag" data-out={project !== undefined || undefined}>{projects[project]?.title}</span>;
}

/** The rings under the visitor's hand: a clear disc, no bigger than the rings, so a finger beside them still scrolls the page. */
export function Handle({ counts, edges, outer, at, during }: { counts: number[]; /** Outer edge of each ring. */ edges: number[]; outer: number; at: [number, number, number]; during: [number, number] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, size: [number, number] = [outer * 2, outer * 2];
    const spot: Spot = { el, station: "skills", at: { wide: at, tall: at }, size: { wide: size, tall: size }, during };
    hotspots.add(spot);
    let ring = -1, from = 0, was = 0;
    const where = (e: PointerEvent) => { const r = el.getBoundingClientRect(), k = outer / (r.width / 2), x = (e.clientX - r.left - r.width / 2) * k, y = -((e.clientY - r.top - r.height / 2) * k) / 0.956; return { far: Math.hypot(x, y), a: Math.atan2(y, x) }; };
    const over = (far: number) => (far < edges[2] + 0.4 ? edges.findIndex((x) => far < x + 0.4) : -1);
    const down = (e: PointerEvent) => {
      const { far, a } = where(e);
      ring = over(far);
      if (ring < 0) return;
      take(ring);
      from = a;
      was = live.goal[ring];
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      const { far, a } = where(e);
      if (ring < 0) { el.style.cursor = over(far) < 0 ? "" : "grab"; return; }
      el.style.cursor = "grabbing";
      let d = a - from;
      d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
      from = a;
      was += d;
      drag(ring, was, counts[ring]);
    };
    const up = () => { if (ring >= 0) turnTo(ring, picks[ring].value, counts[ring]); ring = -1; el.style.cursor = ""; };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => { hotspots.delete(spot); };
  }, [counts, edges, outer, at, during]);
  return <div ref={ref} className="hotspot sk-handle" style={{ clipPath: `circle(${((edges[2] + 0.2) / outer) * 50}%)` }} aria-hidden="true" hidden />;
}
