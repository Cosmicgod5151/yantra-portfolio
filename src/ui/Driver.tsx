"use client";
// Connects the page to the one number. Scrolling sets progress; seek and "Let it run" move the scroll.
import Lenis from "lenis";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { clamp, find, lerp } from "@/engine/math";
import { world } from "@/engine/world";
import * as sound from "@/audio";
import { pause, runStep, running } from "./run";

const TAKES_OVER = ["wheel", "touchmove", "keydown"] as const;

export interface Stop { slug: string; title: string; start: number; end: number; posterAt?: number }

/** Pairs of scroll position and progress, both rising. */
let ys: number[] = [0, 1], ps: number[] = [0, 1];
const progressAt = (y: number) => { const i = Math.min(find(ys, y), ys.length - 2); return clamp(lerp(ps[i], ps[i + 1], clamp((y - ys[i]) / (ys[i + 1] - ys[i] || 1)))); };
export const scrollFor = (p: number) => { const i = Math.min(find(ps, p), ps.length - 2); return lerp(ys[i], ys[i + 1], clamp((p - ps[i]) / (ps[i + 1] - ps[i] || 1e-9))); };

function measure(stops: Stop[]) {
  const pairs: [number, number][] = [[0, 0]], top = (el: Element) => el.getBoundingClientRect().top + scrollY;
  const end = document.documentElement.scrollHeight - innerHeight;
  stops.forEach((s, i) => {
    const section = document.getElementById(s.slug);
    if (!section) return;
    if (i) pairs.push([top(section) - innerHeight / 2, s.start]);
    section.querySelectorAll<HTMLElement>("[data-from]").forEach((beat) => {
      const stay = beat.firstElementChild as HTMLElement, y = top(beat);
      pairs.push([y, lerp(s.start, s.end, Number(beat.dataset.from))], [y + Math.max(1, beat.offsetHeight - stay.offsetHeight), lerp(s.start, s.end, Number(beat.dataset.to))]);
    });
  });
  pairs.push([Math.max(1, end), 1]);
  // Both lists must rise, or the marble would jump.
  ys = []; ps = [];
  for (const [y, p] of pairs) {
    const y2 = clamp(y, 0, Math.max(1, end));
    if (ys.length && (y2 <= ys[ys.length - 1] || p < ps[ps.length - 1])) continue;
    ys.push(y2); ps.push(p);
  }
  if (ps[ps.length - 1] < 1) { if (ys[ys.length - 1] >= end - 1) ps[ps.length - 1] = 1; else { ys.push(Math.max(1, end)); ps.push(1); } }
}

export function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch { return false; }
}

export function Driver({ stops }: { stops: Stop[] }) {
  const [Stage, setStage] = useState<ComponentType<{ onFail: () => void }> | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = new URLSearchParams(location.search), root = document.documentElement;
    world.still = query.has("shoot");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    world.reduced = calm.matches && !world.still;
    history.scrollRestoration = "manual";

    const lenis = world.still || world.reduced ? null : new Lenis({ lerp: 0.12, wheelMultiplier: 0.9, anchors: false });
    let held: number | null = null, stillAt = -1;
    const read = () => {
      if (held !== null) return;
      const p = progressAt(scrollY);
      if (!world.reduced) { world.target = p; return; }
      // Reduced motion: no travel. Fade between still frames, one per block of words.
      const next = stillFor(p, stops);
      if (next === stillAt) return;
      const first = stillAt < 0;
      stillAt = next;
      if (first || !box.current) { world.seek(next); return; }
      box.current.style.opacity = "0";
      setTimeout(() => { world.seek(stillAt); if (box.current) box.current.style.opacity = "1"; }, 200);
    };
    const fit = () => { measure(stops); lenis?.resize(); read(); };
    const seek = (p: number) => {
      held = p;
      const y = scrollFor(p);
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      scrollTo({ top: y, behavior: "instant" });
      world.seek(p);
      requestAnimationFrame(() => requestAnimationFrame(() => { held = world.still ? p : null; }));
    };
    world.jump = seek;
    world.glide = (p, seconds) => {
      held = null;
      pause();
      if (lenis) lenis.scrollTo(scrollFor(p), { duration: seconds, force: true, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
      else scrollTo({ top: scrollFor(p), behavior: "instant" });
    };

    // A visitor who scrolls, swipes or uses the arrow keys takes the marble back.
    const taken = (e: Event) => { if (running.value && !(e instanceof KeyboardEvent && !/^(Arrow|Page|Home|End| )/.test(e.key))) { pause(); held = null; } };
    for (const e of TAKES_OVER) addEventListener(e, taken, { passive: true });

    let frame = 0, last = performance.now(), wasRunning = false;
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000), auto = runStep(dt);
      if (auto !== null) {
        // The page follows the marble, instead of the other way round.
        held = auto;
        world.target = auto;
        const y = scrollFor(auto);
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else scrollTo({ top: y, behavior: "instant" });
      } else if (wasRunning) requestAnimationFrame(() => { held = null; });
      wasRunning = auto !== null;
      lenis?.raf(t);
      world.step(dt);
      sound.tick(dt);
      last = t;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(document.querySelector("main")!);
    addEventListener("resize", fit);
    addEventListener("scroll", read, { passive: true });
    document.fonts?.ready.then(fit);
    if (location.hash) { const s = stops.find((x) => "#" + x.slug === location.hash); if (s) seek(s.start + 1e-4); }

    if (process.env.NODE_ENV !== "production" || world.still || query.has("test")) {
      (window as unknown as { __world: unknown }).__world = {
        seek, get progress() { return world.progress; }, get ready() { return world.ready; }, get place() { return world.place && { slug: world.place.segment.station.slug, u: world.place.u, time: world.place.time }; },
        stops, scrollFor, world, settled: () => world.ready && world.loading === 0, stats: () => world.stats?.() ?? { calls: 0, triangles: 0 }, quality: () => world.qualityName?.() ?? "none",
        record: async (o: object) => (await import("@/audio/record")).record(o),
      };
    }

    // Words first. The 3D comes after, and only if this browser can draw it.
    let gone = false;
    if (query.get("3d") === "off" || !hasWebGL()) root.dataset.world = "off";
    else {
      const start = () => Promise.all([import("@/engine/Stage"), import("@/engine/quality")]).then(([m, q]) => {
        if (gone) return;
        if (query.has("quality")) q.setQuality(query.get("quality") as "low"); else q.chooseQuality();
        setStage(() => m.default);
      }).catch(() => { root.dataset.world = "off"; });
      if (world.still) start(); else setTimeout(start, 60);
    }
    const off = world.listen(() => { if (world.ready && root.dataset.world !== "on") root.dataset.world = "on"; });
    return () => {
      gone = true;
      off(); cancelAnimationFrame(frame); sizes.disconnect(); lenis?.destroy();
      removeEventListener("resize", fit); removeEventListener("scroll", read);
      world.glide = world.jump = null;
      for (const e of TAKES_OVER) removeEventListener(e, taken);
      pause();
    };
  }, [stops]);

  return <div className="stage" ref={box} aria-hidden="true">{Stage && <Stage onFail={() => { document.documentElement.dataset.world = "off"; setStage(null); }} />}</div>;
}

/** The still picture for a place in the night: the middle of the block of words we are in. */
function stillFor(p: number, stops: Stop[]) {
  let best = p, near = Infinity;
  for (const s of stops) document.getElementById(s.slug)?.querySelectorAll<HTMLElement>("[data-from]").forEach((b) => {
    const a = lerp(s.start, s.end, Number(b.dataset.from)), z = lerp(s.start, s.end, Number(b.dataset.to)), mid = (a + z) / 2;
    const off = p >= a && p <= z ? 0 : Math.min(Math.abs(p - a), Math.abs(p - z));
    if (off < near) { near = off; best = mid; }
  });
  return best;
}
